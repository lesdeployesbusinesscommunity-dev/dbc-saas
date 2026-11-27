/**
 * Argent à remettre à un membre qui quitte une vague (3.6.6 du mémoire) :
 *  - démission avant d'avoir reçu la cagnotte : 80 % de ses cotisations ;
 *  - décès avant la cagnotte : toutes ses cotisations, à ses ayants droit ;
 *  - décès après la cagnotte : le reliquat de l'indemnité d'assurance, une
 *    fois sa dette soldée.
 * Comme une cagnotte, le versement se fait hors plateforme et exige deux
 * signatures d'administrateurs différents.
 */
import { ResultatOperation } from '../../../commun/domaine/resultat-operation';
import { signerVersement } from './regles-garanties';

export const MOTIFS_REMBOURSEMENT = ['demission', 'deces', 'reliquat_assurance'] as const;
export type MotifRemboursement = (typeof MOTIFS_REMBOURSEMENT)[number];

export const STATUTS_REMBOURSEMENT = ['a_verser', 'verse'] as const;
export type StatutRemboursement = (typeof STATUTS_REMBOURSEMENT)[number];

export class RemboursementTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly participationId: string,
    public readonly membreId: string,
    public readonly motif: MotifRemboursement,
    /** "membre" ou "ayants_droit". */
    public readonly beneficiaire: 'membre' | 'ayants_droit',
    public readonly montant: number,
    public statut: StatutRemboursement,
    public premierSignataireId: string | null,
    public readonly creeLe: Date,
    public verseLe: Date | null,
  ) {}

  static creer(params: {
    groupeId: string;
    participationId: string;
    membreId: string;
    motif: MotifRemboursement;
    beneficiaire: 'membre' | 'ayants_droit';
    montant: number;
  }): RemboursementTontine {
    return new RemboursementTontine(
      undefined,
      params.groupeId,
      params.participationId,
      params.membreId,
      params.motif,
      params.beneficiaire,
      params.montant,
      'a_verser',
      null,
      new Date(),
      null,
    );
  }

  /** Même règle que les cagnottes : deux administrateurs différents. Vrai quand le versement est complet. */
  signer(signataireId: string | null | undefined, date: Date): ResultatOperation<boolean> {
    if (this.statut !== 'a_verser') {
      return ResultatOperation.echec('Ce remboursement a déjà été versé');
    }
    const resultat = signerVersement({ premierSignataireId: this.premierSignataireId }, signataireId);
    if ('erreur' in resultat) {
      return ResultatOperation.echec(resultat.erreur);
    }
    this.premierSignataireId = resultat.premierSignataireId;
    if (resultat.complet) {
      this.statut = 'verse';
      this.verseLe = date;
    }
    return ResultatOperation.ok(resultat.complet);
  }
}
