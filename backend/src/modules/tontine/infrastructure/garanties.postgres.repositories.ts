import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  DeclarationUrgenceRepositoryPort,
  EchangeRangTontineRepositoryPort,
  MouvementCaisseTontineRepositoryPort,
  MouvementFondsReserveRepositoryPort,
  NoteParrainTontineRepositoryPort,
  ReclamationTontineRepositoryPort,
  RecommandationTontineRepositoryPort,
  RelanceEnregistree,
  RelanceTontineRepositoryPort,
  RemboursementTontineRepositoryPort,
} from '../domaine/garanties.repository.ports';
import {
  MouvementCaisseTontine,
  MouvementFondsReserve,
  TypeMouvementCaisse,
  TypeMouvementFondsReserve,
} from '../domaine/fonds-reserve';
import { MotifRemboursement, RemboursementTontine, StatutRemboursement } from '../domaine/remboursement-tontine';
import { DeclarationUrgence, EchangeRangTontine, RecommandationTontine, StatutEchangeRang } from '../domaine/priorite-tontine';
import { MotifReclamation, ReclamationTontine, StatutReclamation } from '../domaine/reclamation-tontine';
import { EtapeRelance, TypeUrgence } from '../domaine/regles-garanties';
import { NoteParrainTontine } from '../domaine/note-parrain-tontine';
import {
  DeclarationUrgenceOrmEntity,
  EchangeRangTontineOrmEntity,
  MouvementCaisseTontineOrmEntity,
  MouvementFondsReserveOrmEntity,
  NoteParrainTontineOrmEntity,
  ReclamationTontineOrmEntity,
  RecommandationTontineOrmEntity,
  RelanceTontineOrmEntity,
  RemboursementTontineOrmEntity,
} from './garanties.orm-entities';

@Injectable()
export class MouvementFondsReservePostgresRepository implements MouvementFondsReserveRepositoryPort {
  constructor(
    @InjectRepository(MouvementFondsReserveOrmEntity)
    private readonly repository: Repository<MouvementFondsReserveOrmEntity>,
  ) {}

  async sauvegarder(mouvement: MouvementFondsReserve): Promise<MouvementFondsReserve> {
    return this.versDomaine(await this.repository.save({ ...mouvement, id: mouvement.id }));
  }

  async solde(): Promise<number> {
    const ligne = await this.repository.createQueryBuilder('m').select('COALESCE(SUM(m.montant), 0)', 'solde').getRawOne();
    return Number(ligne?.solde ?? 0);
  }

  async lister(limite: number): Promise<MouvementFondsReserve[]> {
    const lignes = await this.repository.find({ order: { creeLe: 'DESC' }, take: limite });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: MouvementFondsReserveOrmEntity): MouvementFondsReserve {
    return new MouvementFondsReserve(
      l.id,
      l.type as TypeMouvementFondsReserve,
      Number(l.montant),
      l.groupeId,
      l.participationId,
      l.numeroCotisation,
      l.libelle,
      l.creeLe,
    );
  }
}

@Injectable()
export class MouvementCaisseTontinePostgresRepository implements MouvementCaisseTontineRepositoryPort {
  constructor(
    @InjectRepository(MouvementCaisseTontineOrmEntity)
    private readonly repository: Repository<MouvementCaisseTontineOrmEntity>,
  ) {}

  async sauvegarder(mouvement: MouvementCaisseTontine): Promise<MouvementCaisseTontine> {
    return this.versDomaine(await this.repository.save({ ...mouvement, id: mouvement.id }));
  }

  async listerParGroupe(groupeId: string): Promise<MouvementCaisseTontine[]> {
    const lignes = await this.repository.find({ where: { groupeId }, order: { creeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: MouvementCaisseTontineOrmEntity): MouvementCaisseTontine {
    return new MouvementCaisseTontine(
      l.id,
      l.groupeId,
      l.type as TypeMouvementCaisse,
      Number(l.montant),
      l.participationId,
      l.numeroCotisation,
      l.libelle,
      l.creeLe,
    );
  }
}

@Injectable()
export class RemboursementTontinePostgresRepository implements RemboursementTontineRepositoryPort {
  constructor(
    @InjectRepository(RemboursementTontineOrmEntity)
    private readonly repository: Repository<RemboursementTontineOrmEntity>,
  ) {}

  async sauvegarder(remboursement: RemboursementTontine): Promise<RemboursementTontine> {
    return this.versDomaine(await this.repository.save({ ...remboursement, id: remboursement.id }));
  }

  async trouverParId(id: string): Promise<RemboursementTontine | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerTous(): Promise<RemboursementTontine[]> {
    const lignes = await this.repository.find({ order: { creeLe: 'DESC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: RemboursementTontineOrmEntity): RemboursementTontine {
    return new RemboursementTontine(
      l.id,
      l.groupeId,
      l.participationId,
      l.membreId,
      l.motif as MotifRemboursement,
      l.beneficiaire as 'membre' | 'ayants_droit',
      Number(l.montant),
      l.statut as StatutRemboursement,
      l.premierSignataireId,
      l.creeLe,
      l.verseLe,
    );
  }
}

@Injectable()
export class RelanceTontinePostgresRepository implements RelanceTontineRepositoryPort {
  constructor(
    @InjectRepository(RelanceTontineOrmEntity)
    private readonly repository: Repository<RelanceTontineOrmEntity>,
  ) {}

  async enregistrerSiNouvelle(participationId: string, numeroCotisation: number, etape: EtapeRelance): Promise<boolean> {
    const resultat = await this.repository
      .createQueryBuilder()
      .insert()
      .values({ participationId, numeroCotisation, etape, creeLe: new Date() })
      .orIgnore()
      .execute();
    // Postgres : ON CONFLICT DO NOTHING ne renvoie aucune ligne quand l'étape existait déjà.
    return Array.isArray(resultat.raw) && resultat.raw.length > 0;
  }

  async listerRecentes(limite: number): Promise<RelanceEnregistree[]> {
    const lignes = await this.repository.find({ order: { creeLe: 'DESC' }, take: limite });
    return lignes.map((l) => ({
      id: l.id,
      participationId: l.participationId,
      numeroCotisation: l.numeroCotisation,
      etape: l.etape as EtapeRelance,
      creeLe: l.creeLe,
    }));
  }
}

@Injectable()
export class DeclarationUrgencePostgresRepository implements DeclarationUrgenceRepositoryPort {
  constructor(
    @InjectRepository(DeclarationUrgenceOrmEntity)
    private readonly repository: Repository<DeclarationUrgenceOrmEntity>,
  ) {}

  async sauvegarder(declaration: DeclarationUrgence): Promise<DeclarationUrgence> {
    return this.versDomaine(await this.repository.save({ ...declaration, id: declaration.id }));
  }

  async trouverParId(id: string): Promise<DeclarationUrgence | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerParGroupe(groupeId: string): Promise<DeclarationUrgence[]> {
    const lignes = await this.repository.find({ where: { groupeId }, order: { creeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerEnAttente(): Promise<DeclarationUrgence[]> {
    const lignes = await this.repository.find({ where: { statut: 'soumise' }, order: { creeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: DeclarationUrgenceOrmEntity): DeclarationUrgence {
    return new DeclarationUrgence(
      l.id,
      l.groupeId,
      l.participationId,
      l.membreId,
      l.type as TypeUrgence,
      l.description,
      l.justificatifUrl,
      l.statut as DeclarationUrgence['statut'],
      l.creeLe,
      l.decideeLe,
    );
  }
}

@Injectable()
export class RecommandationTontinePostgresRepository implements RecommandationTontineRepositoryPort {
  constructor(
    @InjectRepository(RecommandationTontineOrmEntity)
    private readonly repository: Repository<RecommandationTontineOrmEntity>,
  ) {}

  async sauvegarder(recommandation: RecommandationTontine): Promise<RecommandationTontine> {
    return this.versDomaine(await this.repository.save({ ...recommandation, id: recommandation.id }));
  }

  async trouverParId(id: string): Promise<RecommandationTontine | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerParGroupe(groupeId: string): Promise<RecommandationTontine[]> {
    const lignes = await this.repository.find({ where: { groupeId } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerVetosEnAttente(): Promise<RecommandationTontine[]> {
    const lignes = await this.repository.find({ where: { nature: 'veto', statutVeto: 'en_attente' }, order: { creeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: RecommandationTontineOrmEntity): RecommandationTontine {
    return new RecommandationTontine(
      l.id,
      l.groupeId,
      l.votantMembreId,
      l.candidatMembreId,
      l.nature as 'recommandation' | 'veto',
      l.motif,
      l.statutVeto as RecommandationTontine['statutVeto'],
      l.creeLe,
    );
  }
}

@Injectable()
export class EchangeRangTontinePostgresRepository implements EchangeRangTontineRepositoryPort {
  constructor(
    @InjectRepository(EchangeRangTontineOrmEntity)
    private readonly repository: Repository<EchangeRangTontineOrmEntity>,
  ) {}

  async sauvegarder(echange: EchangeRangTontine): Promise<EchangeRangTontine> {
    return this.versDomaine(await this.repository.save({ ...echange, id: echange.id }));
  }

  async trouverParId(id: string): Promise<EchangeRangTontine | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerParGroupe(groupeId: string): Promise<EchangeRangTontine[]> {
    const lignes = await this.repository.find({ where: { groupeId }, order: { creeLe: 'DESC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerAValider(): Promise<EchangeRangTontine[]> {
    const lignes = await this.repository.find({ where: { statut: In(['acceptee']) }, order: { creeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: EchangeRangTontineOrmEntity): EchangeRangTontine {
    return new EchangeRangTontine(
      l.id,
      l.groupeId,
      l.demandeurParticipationId,
      l.partenaireParticipationId,
      l.statut as StatutEchangeRang,
      l.creeLe,
      l.decideLe,
    );
  }
}

@Injectable()
export class ReclamationTontinePostgresRepository implements ReclamationTontineRepositoryPort {
  constructor(
    @InjectRepository(ReclamationTontineOrmEntity)
    private readonly repository: Repository<ReclamationTontineOrmEntity>,
  ) {}

  async sauvegarder(reclamation: ReclamationTontine): Promise<ReclamationTontine> {
    return this.versDomaine(await this.repository.save({ ...reclamation, id: reclamation.id }));
  }

  async trouverParId(id: string): Promise<ReclamationTontine | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerToutes(): Promise<ReclamationTontine[]> {
    const lignes = await this.repository.find({ order: { creeLe: 'DESC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerParMembre(membreId: string): Promise<ReclamationTontine[]> {
    const lignes = await this.repository.find({ where: { membreId }, order: { creeLe: 'DESC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: ReclamationTontineOrmEntity): ReclamationTontine {
    return new ReclamationTontine(
      l.id,
      l.groupeId,
      l.tourId,
      l.membreId,
      l.motif as MotifReclamation,
      l.description,
      l.statut as StatutReclamation,
      l.decision,
      l.creeLe,
      l.decideeLe,
    );
  }
}

@Injectable()
export class NoteParrainTontinePostgresRepository implements NoteParrainTontineRepositoryPort {
  constructor(
    @InjectRepository(NoteParrainTontineOrmEntity)
    private readonly repository: Repository<NoteParrainTontineOrmEntity>,
  ) {}

  async sauvegarder(note: NoteParrainTontine): Promise<NoteParrainTontine> {
    const ligne = await this.repository.save({
      id: note.id,
      groupeId: note.groupeId,
      participationId: note.participationId,
      filleulMembreId: note.filleulMembreId,
      parrainMembreId: note.parrainMembreId,
      demandeeLe: note.demandeeLe,
      echeanceLe: note.echeanceLe,
      rappelsEnvoyes: note.rappelsEnvoyes,
      noteFiabilite: note.notes?.fiabilite ?? null,
      noteEngagement: note.notes?.engagement ?? null,
      noteEspritEquipe: note.notes?.espritEquipe ?? null,
      noteIntegrite: note.notes?.integrite ?? null,
      noteeLe: note.noteeLe,
    });
    return this.versDomaine(ligne);
  }

  async trouverParId(id: string): Promise<NoteParrainTontine | null> {
    const ligne = await this.repository.findOne({ where: { id } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async trouverParParticipation(participationId: string): Promise<NoteParrainTontine | null> {
    const ligne = await this.repository.findOne({ where: { participationId } });
    return ligne ? this.versDomaine(ligne) : null;
  }

  async listerParGroupe(groupeId: string): Promise<NoteParrainTontine[]> {
    const lignes = await this.repository.find({ where: { groupeId }, order: { demandeeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerParParrain(parrainMembreId: string): Promise<NoteParrainTontine[]> {
    const lignes = await this.repository.find({ where: { parrainMembreId }, order: { demandeeLe: 'DESC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  async listerSansNote(): Promise<NoteParrainTontine[]> {
    const lignes = await this.repository.find({ where: { noteeLe: IsNull() }, order: { demandeeLe: 'ASC' } });
    return lignes.map((l) => this.versDomaine(l));
  }

  private versDomaine(l: NoteParrainTontineOrmEntity): NoteParrainTontine {
    const notee = l.noteFiabilite !== null && l.noteEngagement !== null && l.noteEspritEquipe !== null && l.noteIntegrite !== null;
    return new NoteParrainTontine(
      l.id,
      l.groupeId,
      l.participationId,
      l.filleulMembreId,
      l.parrainMembreId,
      l.demandeeLe,
      l.echeanceLe,
      l.rappelsEnvoyes,
      notee
        ? { fiabilite: l.noteFiabilite!, engagement: l.noteEngagement!, espritEquipe: l.noteEspritEquipe!, integrite: l.noteIntegrite! }
        : null,
      l.noteeLe,
    );
  }
}
