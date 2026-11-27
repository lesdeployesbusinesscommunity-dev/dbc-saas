import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { calculerCaisse } from '../domaine/caisse';
import { COTISATIONS_PAR_MEMBRE, prochainBeneficiaire, resteDesBeneficiaires } from '../domaine/participation-tontine';
import { droitsSuspendus } from '../domaine/retards';
import { MouvementCaisseTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { ClassementVagueService } from './classement-vague.service';
import { TourTontine } from '../domaine/tour-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

export interface CloturerToursCommande {
  groupeId: string;
  /** Vrai pour un déclenchement manuel : on signale une erreur si la caisse ne suffit pas. */
  exigerAuMoinsUnTour: boolean;
}

/**
 * Cas d'utilisation 4.4 — "Clôturer un tour". Tant que la caisse couvre la
 * cagnotte, le tour en cours est clôturé au profit du premier membre, dans
 * l'ordre de passage (Score de Priorité DBC), qui n'a pas encore bouffé et dont
 * les droits ne sont pas suspendus (retard de plus de 30 jours), et le tour
 * suivant s'ouvre. Si le classement n'a pas encore été publié au moment de la
 * première cagnotte, il l'est automatiquement. Appelé automatiquement à
 * chaque cotisation confirmée (Système) ou manuellement (Administrateur).
 *
 * La vague se termine quand tous ses membres ont bouffé et payé leurs 12
 * cotisations.
 */
@Injectable()
export class CloturerToursUseCase {
  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
    private readonly tours: TourTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly membres: MembreRepositoryPort,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
    private readonly mouvementsCaisse: MouvementCaisseTontineRepositoryPort,
    private readonly classement: ClassementVagueService,
  ) {}

  async executer(commande: CloturerToursCommande): Promise<TourTontine[]> {
    const groupe = await this.groupes.trouverParId(commande.groupeId);
    if (!groupe) {
      throw new NotFoundException('Vague introuvable');
    }
    if (groupe.statut !== 'en_cours') {
      if (commande.exigerAuMoinsUnTour) {
        throw new BadRequestException('Cette vague est terminée');
      }
      return [];
    }

    let participations = await this.participations.listerParGroupe(groupe.id!);
    const cotisations = await this.cotisations.listerParGroupe(groupe.id!);
    const tours = await this.tours.listerParGroupe(groupe.id!);
    const mouvements = await this.mouvementsCaisse.listerParGroupe(groupe.id!);
    const clotures: TourTontine[] = [];

    // Première cagnotte de la vague : le classement doit être publié avant de désigner qui la reçoit.
    const premierTour = tours.find((t) => t.statut === 'en_cours');
    if (!groupe.classementPublieLe && premierTour && calculerCaisse(cotisations, tours, mouvements) >= premierTour.montant) {
      await this.classement.publier(groupe, null);
      participations = await this.participations.listerParGroupe(groupe.id!);
    }

    const maintenantSuspension = new Date();
    const suspendus = new Set(
      participations
        .filter((p) =>
          droitsSuspendus(
            p,
            cotisations.filter((c) => c.participationId === p.id),
            maintenantSuspension,
          ),
        )
        .map((p) => p.id!),
    );

    for (;;) {
      const tourEnCours = tours.find((t) => t.statut === 'en_cours');
      const beneficiaire = prochainBeneficiaire(participations, suspendus);
      if (!tourEnCours || !beneficiaire) {
        break;
      }

      const maintenant = new Date();
      const resultat = tourEnCours.cloturer({
        beneficiaireMembreId: beneficiaire.membreId,
        caisseDisponible: calculerCaisse(cotisations, tours, mouvements),
        date: maintenant,
      });
      if (!resultat.succes) {
        if (commande.exigerAuMoinsUnTour && clotures.length === 0) {
          throw new BadRequestException(resultat.erreur);
        }
        break;
      }
      await this.tours.sauvegarder(tourEnCours);
      beneficiaire.marquerBeneficiaire(maintenant);
      await this.participations.sauvegarder(beneficiaire);
      clotures.push(tourEnCours);

      await this.prevenir(groupe.id!, groupe.numero, groupe.responsableMembreId, beneficiaire.membreId, tourEnCours.montant);
      await this.enregistrerAudit.executer({
        action: 'tour_tontine_cloture',
        typeEntite: 'TourTontine',
        acteurId: null,
        metadonnees: { tourId: tourEnCours.id, groupeId: groupe.id, beneficiaireMembreId: beneficiaire.membreId },
      });

      if (resteDesBeneficiaires(participations)) {
        tours.push(
          await this.tours.sauvegarder(
            TourTontine.ouvrir({ groupeId: groupe.id!, numero: tours.length + 1, montant: groupe.montantCagnotte }),
          ),
        );
      }
    }

    // Seuls les membres encore actifs comptent : un démissionnaire ou un défunt a été réglé à part.
    const actives = participations.filter((p) => p.estActive);
    const toutPaye = actives.every(
      (p) =>
        cotisations.filter((c) => c.participationId === p.id && c.statut === 'payee').length >= COTISATIONS_PAR_MEMBRE,
    );
    if (actives.length > 0 && actives.every((p) => p.aBouffe) && toutPaye) {
      groupe.terminer();
      await this.groupes.sauvegarder(groupe);
    }

    return clotures;
  }

  private async prevenir(
    groupeId: string,
    numeroVague: number,
    responsableMembreId: string | null,
    beneficiaireMembreId: string,
    montant: number,
  ): Promise<void> {
    await this.notifier.executer({
      destinataireMembreId: beneficiaireMembreId,
      groupeId,
      type: 'cagnotte_attribuee',
      message: `C'est votre tour ! La cagnotte de ${montant} FCFA de la vague n°${numeroVague} vous est attribuée.`,
    });
    if (responsableMembreId && responsableMembreId !== beneficiaireMembreId) {
      const beneficiaire = await this.membres.trouverParId(beneficiaireMembreId);
      await this.notifier.executer({
        destinataireMembreId: responsableMembreId,
        groupeId,
        type: 'cagnotte_attribuee',
        message: `La caisse couvre la cagnotte : ${beneficiaire?.matricule ?? 'un membre'} doit recevoir ${montant} FCFA (vague n°${numeroVague}).`,
      });
    }
  }
}
