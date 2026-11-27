import { Injectable } from '@nestjs/common';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { echeancesEnRetard, historiquePaiements } from '../domaine/retards';
import { HistoriquePaiement } from '../domaine/regles-garanties';

export interface HistoriqueMembreTontine {
  /** Jours de retard de chaque cotisation payée, toutes vagues confondues. */
  paiements: HistoriquePaiement[];
  /** Nombre de cotisations payées en retard. */
  retards: number;
  /** Une échéance est passée et toujours impayée, dans une de ses vagues. */
  retardEnCours: boolean;
}

/** Comportement de paiement d'un membre dans toutes ses vagues (pénalités, Score de Priorité). */
@Injectable()
export class HistoriqueMembreTontineService {
  constructor(
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
  ) {}

  async consulter(membreId: string, maintenant = new Date()): Promise<HistoriqueMembreTontine> {
    const paiements: HistoriquePaiement[] = [];
    let retardEnCours = false;
    for (const participation of await this.participations.listerParMembre(membreId)) {
      const cotisations = await this.cotisations.listerParParticipation(participation.id!);
      paiements.push(...historiquePaiements(participation, cotisations));
      // Un démissionnaire qui n'avait pas bouffé ne doit plus rien ; un défunt non plus.
      const doitEncore = participation.estActive || (participation.statut === 'demissionnaire' && participation.aBouffe);
      if (doitEncore && echeancesEnRetard(participation, cotisations, maintenant).length > 0) {
        retardEnCours = true;
      }
    }
    return { paiements, retards: paiements.filter((p) => p.joursRetard > 0).length, retardEnCours };
  }
}
