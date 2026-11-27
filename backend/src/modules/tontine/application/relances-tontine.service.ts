import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontine } from '../domaine/participation-tontine';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { RelanceTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { echeancesEnRetard } from '../domaine/retards';
import { EtapeRelance, etapeRelance } from '../domaine/regles-garanties';
import { FondsReserveService } from './fonds-reserve.service';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { CloturerToursUseCase } from './cloturer-tours.use-case';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import { ParrainageMlmRepositoryPort } from '../../reseau-mlm/domaine/parrainage-mlm.repository.port';

export interface BilanRelances {
  relances: number;
  avances: number;
  avancesImpossibles: number;
}

/** Toutes les 6 heures : assez fréquent pour respecter les paliers en jours, sans charge inutile. */
const INTERVALLE_MS = 6 * 60 * 60 * 1000;

/**
 * Escalade des retards de cotisation en 5 niveaux (3.6.6 a du mémoire), une
 * fois par échéance et par niveau :
 *  rappel → responsable de la vague → parrain → toute la vague (caution
 *  solidaire) → avance par le Fonds de Réserve, pour que le cycle continue.
 * Tourne toutes les 6 heures ; l'administration peut aussi la lancer à la main.
 */
@Injectable()
export class RelancesTontineService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(RelancesTontineService.name);
  private minuterie: NodeJS.Timeout | null = null;

  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
    private readonly relances: RelanceTontineRepositoryPort,
    private readonly fondsReserve: FondsReserveService,
    private readonly notifier: NotifierMembreTontineService,
    private readonly cloturerTours: CloturerToursUseCase,
    private readonly membres: MembreRepositoryPort,
    private readonly parrainages: ParrainageMlmRepositoryPort,
  ) {}

  onApplicationBootstrap(): void {
    this.minuterie = setInterval(() => {
      this.executer().catch((erreur) => this.logger.error(`Relances tontine : ${(erreur as Error).message}`));
    }, INTERVALLE_MS);
    this.minuterie.unref?.();
  }

  onModuleDestroy(): void {
    if (this.minuterie) clearInterval(this.minuterie);
  }

  /** Le journal de l'escalade : les étapes déclenchées, avec le membre et sa vague. */
  async journal(limite = 200) {
    const relances = await this.relances.listerRecentes(limite);
    return Promise.all(
      relances.map(async (relance) => {
        const participation = await this.participations.trouverParId(relance.participationId);
        const groupe = participation ? await this.groupes.trouverParId(participation.groupeId) : null;
        const membre = participation ? await this.membres.trouverParId(participation.membreId) : null;
        return { relance, participation, groupe, nomMembre: membre?.nomComplet ?? 'Membre' };
      }),
    );
  }

  async executer(maintenant = new Date()): Promise<BilanRelances> {
    const bilan: BilanRelances = { relances: 0, avances: 0, avancesImpossibles: 0 };
    for (const groupe of (await this.groupes.lister()).filter((g) => g.statut === 'en_cours')) {
      const participations = await this.participations.listerParGroupe(groupe.id!);
      let caisseAlimentee = false;
      for (const participation of participations) {
        // Un démissionnaire qui a bouffé reste redevable ; un démissionnaire sans cagnotte ou un défunt, non.
        const doitEncore = participation.estActive || (participation.statut === 'demissionnaire' && participation.aBouffe);
        if (!doitEncore) continue;
        const cotisations = await this.cotisations.listerParParticipation(participation.id!);
        for (const retard of echeancesEnRetard(participation, cotisations, maintenant)) {
          const etape = etapeRelance(retard.jours);
          if (!etape || !(await this.relances.enregistrerSiNouvelle(participation.id!, retard.numero, etape))) continue;
          bilan.relances++;
          const avance = await this.agir(etape, groupe, participation, participations, retard.numero, retard.jours);
          if (avance === true) {
            bilan.avances++;
            caisseAlimentee = true;
          } else if (avance === false) {
            bilan.avancesImpossibles++;
          }
        }
      }
      if (caisseAlimentee) {
        await this.cloturerTours.executer({ groupeId: groupe.id!, exigerAuMoinsUnTour: false });
      }
    }
    if (bilan.relances > 0) {
      this.logger.log(`Relances tontine : ${bilan.relances} relance(s), ${bilan.avances} avance(s) du Fonds de Réserve.`);
    }
    return bilan;
  }

  /** Renvoie vrai / faux pour une avance du Fonds de Réserve (réussie / impossible), rien sinon. */
  private async agir(
    etape: EtapeRelance,
    groupe: GroupeTontine,
    participation: ParticipationTontine,
    participations: ParticipationTontine[],
    numero: number,
    jours: number,
  ): Promise<boolean | undefined> {
    const membre = await this.membres.trouverParId(participation.membreId);
    const qui = membre?.matricule ?? 'Un membre';
    const echeance = `cotisation ${numero} de la vague n°${groupe.numero}`;
    const prevenir = (destinataireMembreId: string, message: string) =>
      this.notifier.executer({ destinataireMembreId, groupeId: groupe.id!, type: 'relance_cotisation', message });

    switch (etape) {
      case 'rappel':
        await prevenir(
          participation.membreId,
          `Rappel : votre ${echeance} est en retard de ${jours} jour(s). Payez-la vite pour limiter la pénalité (20 % jusqu'à J+7).`,
        );
        return undefined;
      case 'responsable':
        if (groupe.responsableMembreId) {
          await prevenir(groupe.responsableMembreId, `${qui} a ${jours} jours de retard sur sa ${echeance} : merci de le contacter.`);
        }
        return undefined;
      case 'parrain': {
        const parrain = (await this.parrainages.listerAncetres(participation.membreId))[0];
        if (parrain) {
          await prevenir(parrain.membreId, `Votre filleul ${qui} a ${jours} jours de retard sur sa ${echeance} : en tant que garant, aidez-le à régulariser.`);
        }
        return undefined;
      }
      case 'caution':
        for (const autre of participations.filter((p) => p.estActive && p.membreId !== participation.membreId)) {
          await prevenir(
            autre.membreId,
            `Caution solidaire : ${qui} a ${jours} jours de retard sur sa ${echeance}. Le groupe peut décider de la couvrir ensemble.`,
          );
        }
        return undefined;
      case 'fonds_reserve': {
        // La 1re cotisation revient à DBC : le fonds n'avance que celles de la caisse.
        if (numero < 2) return undefined;
        const avancee = await this.fondsReserve.avancerCotisation({
          groupeId: groupe.id!,
          participationId: participation.id!,
          numeroCotisation: numero,
          montant: groupe.cotisationMensuelle,
        });
        if (groupe.responsableMembreId) {
          await prevenir(
            groupe.responsableMembreId,
            avancee
              ? `Le Fonds de Réserve a avancé la ${echeance} de ${qui} (${jours} jours de retard) pour ne pas bloquer le cycle.`
              : `Le Fonds de Réserve ne peut pas avancer la ${echeance} de ${qui} (solde insuffisant) : le cycle attend sa régularisation.`,
          );
        }
        await prevenir(
          participation.membreId,
          `Votre ${echeance} a ${jours} jours de retard : le Fonds de Réserve l'a couverte pour votre groupe. Pénalité de 40 % (50 % au-delà de 30 jours) ; au-delà de 30 jours, vous ne pourrez plus recevoir la cagnotte avant d'avoir régularisé.`,
        );
        return avancee;
      }
    }
  }
}
