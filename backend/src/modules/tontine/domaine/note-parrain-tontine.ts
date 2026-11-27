/**
 * Critère 5 du Score de Priorité DBC — la recommandation du mentor-parrain
 * (décision de l'équipe DBC du 27/11/2026, qui remplace le vote du groupe) :
 *  - dès qu'un membre est dans une vague dont le classement n'est pas encore
 *    publié, son parrain direct reçoit d'office une demande de note ;
 *  - il note son filleul de 0 à 10 sur quatre qualités ; la moyenne, arrondie,
 *    donne les points (sur 10) ;
 *  - il a 72 h, avec des rappels automatiques à 24 h, 48 h et 66 h ; sans note
 *    dans ce délai, le critère prend sa valeur par défaut (3 points) ;
 *  - un veto motivé par écrit et reconnu valide retire 5 points (voir
 *    RecommandationTontine, nature "veto").
 */
import { ResultatOperation } from '../../../commun/domaine/resultat-operation';

export const DELAI_NOTE_PARRAIN_HEURES = 72;
export const RAPPELS_NOTE_PARRAIN_HEURES = [24, 48, 66] as const;
export const NOTE_MAX_QUALITE = 10;

export interface NotesQualites {
  fiabilite: number;
  engagement: number;
  espritEquipe: number;
  integrite: number;
}

export type EtatNoteParrain = 'en_attente' | 'notee' | 'expiree';

const HEURE_MS = 60 * 60 * 1000;

export class NoteParrainTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly participationId: string,
    public readonly filleulMembreId: string,
    public readonly parrainMembreId: string,
    public readonly demandeeLe: Date,
    public readonly echeanceLe: Date,
    /** Nombre de rappels déjà envoyés au parrain (0 à 3). */
    public rappelsEnvoyes: number,
    public notes: NotesQualites | null,
    public noteeLe: Date | null,
  ) {}

  static demander(params: {
    groupeId: string;
    participationId: string;
    filleulMembreId: string;
    parrainMembreId: string;
    maintenant: Date;
  }): ResultatOperation<NoteParrainTontine> {
    if (params.filleulMembreId === params.parrainMembreId) {
      return ResultatOperation.echec('Un membre ne peut pas se noter lui-même');
    }
    return ResultatOperation.ok(
      new NoteParrainTontine(
        undefined,
        params.groupeId,
        params.participationId,
        params.filleulMembreId,
        params.parrainMembreId,
        params.maintenant,
        new Date(params.maintenant.getTime() + DELAI_NOTE_PARRAIN_HEURES * HEURE_MS),
        0,
        null,
        null,
      ),
    );
  }

  etat(maintenant: Date): EtatNoteParrain {
    if (this.notes) return 'notee';
    return maintenant > this.echeanceLe ? 'expiree' : 'en_attente';
  }

  /** Moyenne des quatre qualités, à un chiffre après la virgule ; null tant qu'il n'a pas noté. */
  get moyenne(): number | null {
    if (!this.notes) return null;
    const { fiabilite, engagement, espritEquipe, integrite } = this.notes;
    return Math.round(((fiabilite + engagement + espritEquipe + integrite) / 4) * 10) / 10;
  }

  /** Combien de rappels devraient être partis à cette heure (paliers 24 h, 48 h, 66 h atteints). */
  rappelsDus(maintenant: Date): number {
    if (this.etat(maintenant) !== 'en_attente') return this.rappelsEnvoyes;
    const ecoulees = (maintenant.getTime() - this.demandeeLe.getTime()) / HEURE_MS;
    return RAPPELS_NOTE_PARRAIN_HEURES.filter((heures) => heures <= ecoulees).length;
  }

  noter(parrainMembreId: string, notes: NotesQualites, maintenant: Date): ResultatOperation<void> {
    if (parrainMembreId !== this.parrainMembreId) {
      return ResultatOperation.echec("Seul le parrain de ce membre peut le noter");
    }
    const etat = this.etat(maintenant);
    if (etat === 'notee') return ResultatOperation.echec('Vous avez déjà noté ce membre');
    if (etat === 'expiree') {
      return ResultatOperation.echec('Le délai de 72 h est dépassé : la valeur par défaut s’applique');
    }
    const valeurs = [notes.fiabilite, notes.engagement, notes.espritEquipe, notes.integrite];
    if (valeurs.some((v) => !Number.isInteger(v) || v < 0 || v > NOTE_MAX_QUALITE)) {
      return ResultatOperation.echec(`Chaque qualité se note par un nombre entier de 0 à ${NOTE_MAX_QUALITE}`);
    }
    this.notes = { ...notes };
    this.noteeLe = maintenant;
    return ResultatOperation.ok();
  }
}
