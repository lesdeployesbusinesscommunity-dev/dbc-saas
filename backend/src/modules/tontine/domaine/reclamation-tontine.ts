/**
 * Contestation d'une cagnotte (3.6.6 b du mémoire) : ordre de réception
 * contesté, montant inférieur à l'attendu, soupçon de favoritisme. Déposée
 * dans les 7 jours qui suivent l'attribution de la cagnotte contestée, examinée
 * par l'administration (Comité de médiation), puis, si le membre conteste la
 * décision, confiée à un médiateur externe.
 */
import { ResultatOperation } from '../../../commun/domaine/resultat-operation';

export const MOTIFS_RECLAMATION = ['ordre', 'montant', 'favoritisme'] as const;
export type MotifReclamation = (typeof MOTIFS_RECLAMATION)[number];

export const STATUTS_RECLAMATION = ['deposee', 'acceptee', 'rejetee', 'mediation'] as const;
export type StatutReclamation = (typeof STATUTS_RECLAMATION)[number];

/** Délai pour contester une cagnotte, à compter de son attribution. */
export const JOURS_POUR_RECLAMER = 7;

export class ReclamationTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly tourId: string,
    public readonly membreId: string,
    public readonly motif: MotifReclamation,
    public readonly description: string,
    public statut: StatutReclamation,
    public decision: string | null,
    public readonly creeLe: Date,
    public decideeLe: Date | null,
  ) {}

  static deposer(params: {
    groupeId: string;
    tourId: string;
    membreId: string;
    motif: MotifReclamation;
    description: string;
    attribueeLe: Date;
    maintenant: Date;
  }): ResultatOperation<ReclamationTontine> {
    if (!params.description.trim()) {
      return ResultatOperation.echec('Précisez le motif de votre réclamation');
    }
    const limite = new Date(params.attribueeLe.getTime() + JOURS_POUR_RECLAMER * 24 * 60 * 60 * 1000);
    if (params.maintenant > limite) {
      return ResultatOperation.echec(`Une cagnotte se conteste dans les ${JOURS_POUR_RECLAMER} jours qui suivent son attribution`);
    }
    return ResultatOperation.ok(
      new ReclamationTontine(
        undefined,
        params.groupeId,
        params.tourId,
        params.membreId,
        params.motif,
        params.description.trim(),
        'deposee',
        null,
        params.maintenant,
        null,
      ),
    );
  }

  decider(acceptee: boolean, decision: string, date: Date): ResultatOperation<void> {
    if (this.statut !== 'deposee') {
      return ResultatOperation.echec('Cette réclamation a déjà été examinée');
    }
    if (!decision.trim()) {
      return ResultatOperation.echec('La décision doit être motivée');
    }
    this.statut = acceptee ? 'acceptee' : 'rejetee';
    this.decision = decision.trim();
    this.decideeLe = date;
    return ResultatOperation.ok();
  }

  /** Le membre conteste le rejet : un médiateur externe est saisi (30 jours au plus). */
  demanderMediation(): ResultatOperation<void> {
    if (this.statut !== 'rejetee') {
      return ResultatOperation.echec('Seule une réclamation rejetée peut être portée en médiation');
    }
    this.statut = 'mediation';
    return ResultatOperation.ok();
  }
}
