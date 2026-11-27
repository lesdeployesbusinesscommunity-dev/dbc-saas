/**
 * Retards de cotisation d'une participation, à partir de ses échéances
 * mensuelles (voir ParticipationTontine.echeance) et de ses cotisations payées.
 */
import { CotisationTontine } from './cotisation-tontine';
import { ParticipationTontine } from './participation-tontine';
import { HistoriquePaiement, JOURS_AVANT_SUSPENSION, joursDeRetard } from './regles-garanties';

export interface EcheanceEnRetard {
  numero: number;
  jours: number;
}

/** Échéances déjà passées et toujours impayées, de la plus ancienne à la plus récente. */
export function echeancesEnRetard(
  participation: ParticipationTontine,
  cotisations: CotisationTontine[],
  maintenant: Date,
): EcheanceEnRetard[] {
  const payees = new Set(cotisations.filter((c) => c.statut === 'payee').map((c) => c.numero));
  const enRetard: EcheanceEnRetard[] = [];
  for (let numero = 1; numero <= participation.cotisationsAttendues(maintenant); numero++) {
    if (payees.has(numero)) continue;
    const jours = joursDeRetard(participation.echeance(numero), maintenant);
    if (jours > 0) enRetard.push({ numero, jours });
  }
  return enRetard;
}

/** Droits suspendus : une échéance impayée depuis plus de 30 jours (tableau XXIII du mémoire). */
export function droitsSuspendus(
  participation: ParticipationTontine,
  cotisations: CotisationTontine[],
  maintenant: Date,
): boolean {
  return echeancesEnRetard(participation, cotisations, maintenant).some((e) => e.jours > JOURS_AVANT_SUSPENSION);
}

/** Jours de retard de chaque cotisation payée — l'historique du critère « régularité ». */
export function historiquePaiements(participation: ParticipationTontine, cotisations: CotisationTontine[]): HistoriquePaiement[] {
  return cotisations
    .filter((c) => c.statut === 'payee' && c.payeeLe)
    .map((c) => ({ joursRetard: joursDeRetard(participation.echeance(c.numero), c.payeeLe!) }));
}
