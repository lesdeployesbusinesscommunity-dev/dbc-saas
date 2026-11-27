import { Column, Entity, Index, PrimaryGeneratedColumn, Unique } from 'typeorm';

/** Registre du Fonds de Réserve de Solidarité (compte C). */
@Entity({ name: 'mouvements_fonds_reserve' })
export class MouvementFondsReserveOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  montant: number;

  @Column({ name: 'groupe_id', type: 'uuid', nullable: true })
  groupeId: string | null;

  @Column({ name: 'participation_id', type: 'uuid', nullable: true })
  participationId: string | null;

  @Column({ name: 'numero_cotisation', type: 'int', nullable: true })
  numeroCotisation: number | null;

  @Column({ type: 'text' })
  libelle: string;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}

@Entity({ name: 'mouvements_caisse_tontine' })
export class MouvementCaisseTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  montant: number;

  @Column({ name: 'participation_id', type: 'uuid', nullable: true })
  participationId: string | null;

  @Column({ name: 'numero_cotisation', type: 'int', nullable: true })
  numeroCotisation: number | null;

  @Column({ type: 'text' })
  libelle: string;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}

@Entity({ name: 'remboursements_tontine' })
export class RemboursementTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'participation_id', type: 'uuid' })
  participationId: string;

  @Column({ name: 'membre_id', type: 'uuid' })
  membreId: string;

  @Column({ type: 'varchar' })
  motif: string;

  @Column({ type: 'varchar' })
  beneficiaire: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  montant: number;

  @Column({ type: 'varchar' })
  statut: string;

  @Column({ name: 'premier_signataire_id', type: 'uuid', nullable: true })
  premierSignataireId: string | null;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;

  @Column({ name: 'verse_le', type: 'timestamptz', nullable: true })
  verseLe: Date | null;
}

/** Une étape d'escalade n'est faite qu'une fois par échéance. */
@Entity({ name: 'relances_tontine' })
@Unique(['participationId', 'numeroCotisation', 'etape'])
export class RelanceTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'participation_id', type: 'uuid' })
  participationId: string;

  @Column({ name: 'numero_cotisation', type: 'int' })
  numeroCotisation: number;

  @Column({ type: 'varchar' })
  etape: string;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}

@Entity({ name: 'urgences_tontine' })
export class DeclarationUrgenceOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'participation_id', type: 'uuid' })
  participationId: string;

  @Column({ name: 'membre_id', type: 'uuid' })
  membreId: string;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'justificatif_url', type: 'varchar', nullable: true })
  justificatifUrl: string | null;

  @Column({ type: 'varchar' })
  statut: string;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;

  @Column({ name: 'decidee_le', type: 'timestamptz', nullable: true })
  decideeLe: Date | null;
}

/** Un membre ne recommande (ou ne met son veto sur) un même membre qu'une fois par vague. */
@Entity({ name: 'recommandations_tontine' })
@Unique(['groupeId', 'votantMembreId', 'candidatMembreId', 'nature'])
export class RecommandationTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'votant_membre_id', type: 'uuid' })
  votantMembreId: string;

  @Column({ name: 'candidat_membre_id', type: 'uuid' })
  candidatMembreId: string;

  @Column({ type: 'varchar' })
  nature: string;

  @Column({ type: 'text', nullable: true })
  motif: string | null;

  @Column({ name: 'statut_veto', type: 'varchar', nullable: true })
  statutVeto: string | null;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}

/** Une seule demande de note par membre et par vague (participation). */
@Entity({ name: 'notes_parrain_tontine' })
@Unique(['participationId'])
export class NoteParrainTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'participation_id', type: 'uuid' })
  participationId: string;

  @Column({ name: 'filleul_membre_id', type: 'uuid' })
  filleulMembreId: string;

  @Index()
  @Column({ name: 'parrain_membre_id', type: 'uuid' })
  parrainMembreId: string;

  @Column({ name: 'demandee_le', type: 'timestamptz' })
  demandeeLe: Date;

  @Column({ name: 'echeance_le', type: 'timestamptz' })
  echeanceLe: Date;

  @Column({ name: 'rappels_envoyes', type: 'int', default: 0 })
  rappelsEnvoyes: number;

  @Column({ name: 'note_fiabilite', type: 'int', nullable: true })
  noteFiabilite: number | null;

  @Column({ name: 'note_engagement', type: 'int', nullable: true })
  noteEngagement: number | null;

  @Column({ name: 'note_esprit_equipe', type: 'int', nullable: true })
  noteEspritEquipe: number | null;

  @Column({ name: 'note_integrite', type: 'int', nullable: true })
  noteIntegrite: number | null;

  @Column({ name: 'notee_le', type: 'timestamptz', nullable: true })
  noteeLe: Date | null;
}

@Entity({ name: 'echanges_rang_tontine' })
export class EchangeRangTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'demandeur_participation_id', type: 'uuid' })
  demandeurParticipationId: string;

  @Column({ name: 'partenaire_participation_id', type: 'uuid' })
  partenaireParticipationId: string;

  @Column({ type: 'varchar' })
  statut: string;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;

  @Column({ name: 'decide_le', type: 'timestamptz', nullable: true })
  decideLe: Date | null;
}

@Entity({ name: 'reclamations_tontine' })
export class ReclamationTontineOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'groupe_id', type: 'uuid' })
  groupeId: string;

  @Column({ name: 'tour_id', type: 'uuid' })
  tourId: string;

  @Index()
  @Column({ name: 'membre_id', type: 'uuid' })
  membreId: string;

  @Column({ type: 'varchar' })
  motif: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar' })
  statut: string;

  @Column({ type: 'text', nullable: true })
  decision: string | null;

  @Column({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;

  @Column({ name: 'decidee_le', type: 'timestamptz', nullable: true })
  decideeLe: Date | null;
}

export const ENTITES_GARANTIES_TONTINE = [
  MouvementFondsReserveOrmEntity,
  MouvementCaisseTontineOrmEntity,
  RemboursementTontineOrmEntity,
  RelanceTontineOrmEntity,
  DeclarationUrgenceOrmEntity,
  RecommandationTontineOrmEntity,
  NoteParrainTontineOrmEntity,
  EchangeRangTontineOrmEntity,
  ReclamationTontineOrmEntity,
];
