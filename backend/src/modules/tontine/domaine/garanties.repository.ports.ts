/**
 * Ports des données des garanties de la Tontine Royale (Fonds de Réserve,
 * remboursements, priorité, notes des parrains, réclamations, relances).
 */
import { MouvementCaisseTontine, MouvementFondsReserve } from './fonds-reserve';
import { RemboursementTontine } from './remboursement-tontine';
import { DeclarationUrgence, EchangeRangTontine, RecommandationTontine } from './priorite-tontine';
import { ReclamationTontine } from './reclamation-tontine';
import { EtapeRelance } from './regles-garanties';
import { NoteParrainTontine } from './note-parrain-tontine';

export abstract class MouvementFondsReserveRepositoryPort {
  abstract sauvegarder(mouvement: MouvementFondsReserve): Promise<MouvementFondsReserve>;
  abstract solde(): Promise<number>;
  /** Les plus récents d'abord. */
  abstract lister(limite: number): Promise<MouvementFondsReserve[]>;
}

export abstract class MouvementCaisseTontineRepositoryPort {
  abstract sauvegarder(mouvement: MouvementCaisseTontine): Promise<MouvementCaisseTontine>;
  abstract listerParGroupe(groupeId: string): Promise<MouvementCaisseTontine[]>;
}

export abstract class RemboursementTontineRepositoryPort {
  abstract sauvegarder(remboursement: RemboursementTontine): Promise<RemboursementTontine>;
  abstract trouverParId(id: string): Promise<RemboursementTontine | null>;
  /** Les plus récents d'abord. */
  abstract listerTous(): Promise<RemboursementTontine[]>;
}

/** Une étape de relance déjà déclenchée (journal de l'escalade). */
export interface RelanceEnregistree {
  id: string;
  participationId: string;
  numeroCotisation: number;
  etape: EtapeRelance;
  creeLe: Date;
}

export abstract class RelanceTontineRepositoryPort {
  /** Enregistre l'étape ; renvoie faux si elle avait déjà été faite pour cette échéance. */
  abstract enregistrerSiNouvelle(participationId: string, numeroCotisation: number, etape: EtapeRelance): Promise<boolean>;
  /** Les étapes déclenchées, les plus récentes d'abord. */
  abstract listerRecentes(limite: number): Promise<RelanceEnregistree[]>;
}

export abstract class DeclarationUrgenceRepositoryPort {
  abstract sauvegarder(declaration: DeclarationUrgence): Promise<DeclarationUrgence>;
  abstract trouverParId(id: string): Promise<DeclarationUrgence | null>;
  abstract listerParGroupe(groupeId: string): Promise<DeclarationUrgence[]>;
  abstract listerEnAttente(): Promise<DeclarationUrgence[]>;
}

export abstract class RecommandationTontineRepositoryPort {
  abstract sauvegarder(recommandation: RecommandationTontine): Promise<RecommandationTontine>;
  abstract trouverParId(id: string): Promise<RecommandationTontine | null>;
  abstract listerParGroupe(groupeId: string): Promise<RecommandationTontine[]>;
  abstract listerVetosEnAttente(): Promise<RecommandationTontine[]>;
}

export abstract class NoteParrainTontineRepositoryPort {
  abstract sauvegarder(note: NoteParrainTontine): Promise<NoteParrainTontine>;
  abstract trouverParId(id: string): Promise<NoteParrainTontine | null>;
  abstract trouverParParticipation(participationId: string): Promise<NoteParrainTontine | null>;
  abstract listerParGroupe(groupeId: string): Promise<NoteParrainTontine[]>;
  /** Les demandes reçues par un parrain, les plus récentes d'abord. */
  abstract listerParParrain(parrainMembreId: string): Promise<NoteParrainTontine[]>;
  /** Les demandes sans note : le service y envoie les rappels. */
  abstract listerSansNote(): Promise<NoteParrainTontine[]>;
}

export abstract class EchangeRangTontineRepositoryPort {
  abstract sauvegarder(echange: EchangeRangTontine): Promise<EchangeRangTontine>;
  abstract trouverParId(id: string): Promise<EchangeRangTontine | null>;
  abstract listerParGroupe(groupeId: string): Promise<EchangeRangTontine[]>;
  abstract listerAValider(): Promise<EchangeRangTontine[]>;
}

export abstract class ReclamationTontineRepositoryPort {
  abstract sauvegarder(reclamation: ReclamationTontine): Promise<ReclamationTontine>;
  abstract trouverParId(id: string): Promise<ReclamationTontine | null>;
  /** Les plus récentes d'abord. */
  abstract listerToutes(): Promise<ReclamationTontine[]>;
  abstract listerParMembre(membreId: string): Promise<ReclamationTontine[]>;
}
