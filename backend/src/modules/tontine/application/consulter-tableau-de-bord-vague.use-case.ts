import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { calculerCaisse } from '../domaine/caisse';
import { COTISATIONS_PAR_MEMBRE, placesDePassage } from '../domaine/participation-tontine';
import { MoisVague, calculerCalendrierVague } from '../domaine/calendrier-vague';
import { joursDeRetard } from '../domaine/regles-garanties';
import { MouvementCaisseTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { TourTontine } from '../domaine/tour-tontine';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';

export interface LigneMembreVague {
  membreId: string;
  matricule: string | null;
  nom: string;
  ville: string | null;
  rang: number;
  rejointLe: Date;
  cotisationsPayees: number;
  cotisationsAttendues: number;
  enRetard: boolean;
  /** Jours écoulés depuis l'échéance de la plus ancienne cotisation impayée (0 s'il est à jour). */
  joursRetard: number;
  paiementEnCours: boolean;
  beneficiaireLe: Date | null;
  /** Une case par cotisation attendue à ce jour : payée ou non. */
  historique: boolean[];
  /** Les cotisations payées : numéro, date et montant (cotisation seule, hors frais). */
  paiements: { numero: number; payeeLe: Date | null; montant: number }[];
  /** Sorti de la vague (démission, décès) : il n'a plus de place dans l'ordre de passage. */
  sorti: boolean;
}

export interface TableauDeBordVague {
  groupe: GroupeTontine;
  caisse: number;
  totalVerseDbc: number;
  totalFraisRetrait: number;
  membres: LigneMembreVague[];
  tours: TourTontine[];
  /** Le calendrier des cagnottes, mois par mois (le même que voit le membre). */
  calendrier: MoisVague[];
}

/**
 * Tableau de bord d'une vague, pour l'administrateur ou son responsable : qui
 * a payé, qui est en retard, qui a bouffé, combien il y a en caisse, et le
 * calendrier des cagnottes (réel puis projeté). Il se met
 * à jour à chaque cotisation confirmée puisqu'il est recalculé à la lecture.
 */
@Injectable()
export class ConsulterTableauDeBordVagueUseCase {
  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
    private readonly tours: TourTontineRepositoryPort,
    private readonly membres: MembreRepositoryPort,
    private readonly mouvementsCaisse: MouvementCaisseTontineRepositoryPort,
  ) {}

  /** `responsableMembreId` renseigné : on vérifie que le demandeur est bien le responsable de la vague. */
  async executer(commande: { groupeId: string; responsableMembreId?: string }): Promise<TableauDeBordVague> {
    const groupe = await this.groupes.trouverParId(commande.groupeId);
    if (!groupe) {
      throw new NotFoundException('Vague introuvable');
    }
    if (commande.responsableMembreId !== undefined && groupe.responsableMembreId !== commande.responsableMembreId) {
      throw new ForbiddenException('Vous n’êtes pas le responsable de cette vague');
    }

    const participations = await this.participations.listerParGroupe(groupe.id!);
    const cotisations = await this.cotisations.listerParGroupe(groupe.id!);
    const tours = await this.tours.listerParGroupe(groupe.id!);
    const maintenant = new Date();

    // Rang = place dans l'ordre de passage (Score de Priorité DBC).
    const places = placesDePassage(participations);
    const membres: LigneMembreVague[] = [];
    for (const participation of participations) {
      const siennes = cotisations.filter((c) => c.participationId === participation.id);
      const payees = siennes.filter((c) => c.statut === 'payee').length;
      const numerosPayes = new Set(siennes.filter((c) => c.statut === 'payee').map((c) => c.numero));
      const attendues = participation.cotisationsAttendues(maintenant);
      const membre = await this.membres.trouverParId(participation.membreId);
      membres.push({
        membreId: participation.membreId,
        matricule: membre?.matricule ?? null,
        nom: membre?.nomComplet ?? 'Membre',
        ville: [membre?.profil.ville, membre?.profil.pays].filter(Boolean).join(', ') || null,
        rang: places.get(participation.id!) ?? participation.rang,
        rejointLe: participation.rejointLe,
        cotisationsPayees: payees,
        cotisationsAttendues: attendues,
        enRetard: payees < attendues,
        joursRetard: payees < attendues ? joursDeRetard(participation.echeance(payees + 1), maintenant) : 0,
        paiementEnCours: siennes.some((c) => c.statut === 'en_attente'),
        beneficiaireLe: participation.beneficiaireLe,
        historique: Array.from({ length: attendues }, (_, i) => numerosPayes.has(i + 1)),
        paiements: siennes
          .filter((c) => c.statut === 'payee')
          .map((c) => ({ numero: c.numero, payeeLe: c.payeeLe, montant: c.montant }))
          .sort((a, b) => a.numero - b.numero),
        sorti: !places.has(participation.id!),
      });
    }

    const payees = cotisations.filter((c) => c.statut === 'payee');
    const caisse = calculerCaisse(cotisations, tours, await this.mouvementsCaisse.listerParGroupe(groupe.id!));
    const calendrier = calculerCalendrierVague({
      ouverteLe: groupe.creeLe,
      maintenant,
      cagnotte: groupe.montantCagnotte,
      cotisationMensuelle: groupe.cotisationMensuelle,
      caisseActuelle: caisse,
      participants: participations
        .filter((p) => places.has(p.id!))
        .map((p) => ({
          membreId: p.membreId,
          rang: places.get(p.id!)!,
          beneficiaireLe: p.beneficiaireLe,
          cotisationsCaisseRestantes:
            COTISATIONS_PAR_MEMBRE -
            1 -
            cotisations.filter((c) => c.participationId === p.id && c.statut === 'payee' && c.destination === 'caisse').length,
        })),
    });
    return {
      groupe,
      caisse,
      totalVerseDbc: payees.filter((c) => c.destination === 'dbc').reduce((total, c) => total + c.montant, 0),
      totalFraisRetrait: payees.reduce((total, c) => total + c.fraisRetrait, 0),
      membres,
      tours,
      calendrier,
    };
  }
}
