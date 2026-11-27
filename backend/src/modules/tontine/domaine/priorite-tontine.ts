/**
 * Ce que les membres déclarent pour le Score de Priorité DBC (3.6.7 du mémoire) :
 *  - une URGENCE documentée (critère 1), validée par l'administration ;
 *  - des RECOMMANDATIONS entre membres d'une vague (critère 5), et des VETOS
 *    motivés par écrit, qui ne comptent qu'une fois reconnus valides ;
 *  - des ÉCHANGES DE RANG entre deux membres (règle d'or 4) : proposés par
 *    l'un, acceptés par l'autre, validés par l'administration.
 */
import { ResultatOperation } from '../../../commun/domaine/resultat-operation';
import { TypeUrgence } from './regles-garanties';

export type DecisionAdmin = 'validee' | 'rejetee';

export class DeclarationUrgence {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly participationId: string,
    public readonly membreId: string,
    public readonly type: TypeUrgence,
    public readonly description: string,
    public readonly justificatifUrl: string | null,
    public statut: 'soumise' | DecisionAdmin,
    public readonly creeLe: Date,
    public decideeLe: Date | null,
  ) {}

  static soumettre(params: {
    groupeId: string;
    participationId: string;
    membreId: string;
    type: TypeUrgence;
    description: string;
    justificatifUrl?: string | null;
  }): ResultatOperation<DeclarationUrgence> {
    if (!params.description.trim()) {
      return ResultatOperation.echec('Décrivez votre urgence');
    }
    return ResultatOperation.ok(
      new DeclarationUrgence(
        undefined,
        params.groupeId,
        params.participationId,
        params.membreId,
        params.type,
        params.description.trim(),
        params.justificatifUrl ?? null,
        'soumise',
        new Date(),
        null,
      ),
    );
  }

  decider(decision: DecisionAdmin, date: Date): ResultatOperation<void> {
    if (this.statut !== 'soumise') {
      return ResultatOperation.echec('Cette urgence a déjà été examinée');
    }
    this.statut = decision;
    this.decideeLe = date;
    return ResultatOperation.ok();
  }
}

export class RecommandationTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly votantMembreId: string,
    public readonly candidatMembreId: string,
    public readonly nature: 'recommandation' | 'veto',
    public readonly motif: string | null,
    /** Pour un veto : en attente de l'administration, puis validé ou rejeté. */
    public statutVeto: 'en_attente' | 'valide' | 'rejete' | null,
    public readonly creeLe: Date,
  ) {}

  static creer(params: {
    groupeId: string;
    votantMembreId: string;
    candidatMembreId: string;
    nature: 'recommandation' | 'veto';
    motif?: string | null;
  }): ResultatOperation<RecommandationTontine> {
    if (params.votantMembreId === params.candidatMembreId) {
      return ResultatOperation.echec('Vous ne pouvez pas voter pour vous-même');
    }
    if (params.nature === 'veto' && !params.motif?.trim()) {
      return ResultatOperation.echec('Un veto doit être motivé par écrit');
    }
    return ResultatOperation.ok(
      new RecommandationTontine(
        undefined,
        params.groupeId,
        params.votantMembreId,
        params.candidatMembreId,
        params.nature,
        params.motif?.trim() || null,
        params.nature === 'veto' ? 'en_attente' : null,
        new Date(),
      ),
    );
  }

  deciderVeto(decision: 'valide' | 'rejete'): ResultatOperation<void> {
    if (this.nature !== 'veto' || this.statutVeto !== 'en_attente') {
      return ResultatOperation.echec('Ce veto a déjà été examiné');
    }
    this.statutVeto = decision;
    return ResultatOperation.ok();
  }
}

export const STATUTS_ECHANGE_RANG = ['proposee', 'acceptee', 'validee', 'refusee'] as const;
export type StatutEchangeRang = (typeof STATUTS_ECHANGE_RANG)[number];

export class EchangeRangTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly demandeurParticipationId: string,
    public readonly partenaireParticipationId: string,
    public statut: StatutEchangeRang,
    public readonly creeLe: Date,
    public decideLe: Date | null,
  ) {}

  static proposer(params: {
    groupeId: string;
    demandeurParticipationId: string;
    partenaireParticipationId: string;
  }): ResultatOperation<EchangeRangTontine> {
    if (params.demandeurParticipationId === params.partenaireParticipationId) {
      return ResultatOperation.echec('Choisissez un autre membre de la vague');
    }
    return ResultatOperation.ok(
      new EchangeRangTontine(
        undefined,
        params.groupeId,
        params.demandeurParticipationId,
        params.partenaireParticipationId,
        'proposee',
        new Date(),
        null,
      ),
    );
  }

  /** Le partenaire co-signe (accepte) ou refuse. */
  repondre(accepte: boolean, date: Date): ResultatOperation<void> {
    if (this.statut !== 'proposee') {
      return ResultatOperation.echec('Cet échange n’attend plus de réponse');
    }
    this.statut = accepte ? 'acceptee' : 'refusee';
    this.decideLe = accepte ? null : date;
    return ResultatOperation.ok();
  }

  /** L'administration valide (l'échange devient définitif) ou refuse. */
  decider(valide: boolean, date: Date): ResultatOperation<void> {
    if (this.statut !== 'acceptee') {
      return ResultatOperation.echec('Seul un échange accepté par les deux membres peut être validé');
    }
    this.statut = valide ? 'validee' : 'refusee';
    this.decideLe = date;
    return ResultatOperation.ok();
  }
}
