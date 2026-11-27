/**
 * Entité de domaine pure. Appartenance d'un membre à une vague (classe
 * "MembreGroupe" du cahier de conception, module 4).
 *
 * Le rang matérialise l'ancienneté dans la vague (1 = premier entré). L'ordre
 * de passage pour bouffer est fixé par le Score de Priorité DBC (voir
 * ClassementVagueService) : `ordrePassage`, figé à la publication du
 * classement. Tant qu'il n'est pas publié, l'ancienneté sert d'ordre provisoire.
 *
 * Statut : "active", ou "demissionnaire" / "decede" (voir SortieMembreTontineUseCase).
 * Un membre sorti ne peut plus recevoir la cagnotte.
 *
 * Chaque membre doit 12 cotisations comptées à partir de SA date d'entrée
 * (1 pour DBC + 11 pour la caisse), même s'il rejoint une vague déjà lancée.
 */
import { ResultatOperation } from '../../../commun/domaine/resultat-operation';
import { ajouterMois } from './calendrier';

export const COTISATIONS_PAR_MEMBRE = 12;

export const STATUTS_PARTICIPATION = ['active', 'demissionnaire', 'decede'] as const;
export type StatutParticipation = (typeof STATUTS_PARTICIPATION)[number];

export class ParticipationTontine {
  private constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly membreId: string,
    public readonly rang: number,
    public readonly rejointLe: Date,
    public beneficiaireLe: Date | null,
    public statut: StatutParticipation,
    public quitteLe: Date | null,
    public ordrePassage: number | null,
    public scorePriorite: number | null,
  ) {}

  /**
   * `rang` = ordre d'arrivée dans la vague. Il peut dépasser 11 quand un
   * remplaçant prend la place d'un démissionnaire : c'est le nombre de
   * membres ACTIFS qui est limité à 11 (voir GroupeTontine.peutAccueillir).
   */
  static creer(params: { groupeId: string; membreId: string; rang: number; rejointLe?: Date }): ResultatOperation<ParticipationTontine> {
    if (!Number.isInteger(params.rang) || params.rang < 1) {
      return ResultatOperation.echec('Le rang doit être un entier positif');
    }
    return ResultatOperation.ok(
      new ParticipationTontine(
        undefined,
        params.groupeId,
        params.membreId,
        params.rang,
        params.rejointLe ?? new Date(),
        null,
        'active',
        null,
        null,
        null,
      ),
    );
  }

  static depuisPersistance(donnees: {
    id: string;
    groupeId: string;
    membreId: string;
    rang: number;
    rejointLe: Date;
    beneficiaireLe: Date | null;
    statut: StatutParticipation;
    quitteLe: Date | null;
    ordrePassage: number | null;
    scorePriorite: number | null;
  }): ParticipationTontine {
    return new ParticipationTontine(
      donnees.id,
      donnees.groupeId,
      donnees.membreId,
      donnees.rang,
      donnees.rejointLe,
      donnees.beneficiaireLe,
      donnees.statut,
      donnees.quitteLe,
      donnees.ordrePassage,
      donnees.scorePriorite,
    );
  }

  get estActive(): boolean {
    return this.statut === 'active';
  }

  /** Le membre quitte la vague (démission ou décès) : il ne pourra plus recevoir la cagnotte. */
  sortir(motif: 'demissionnaire' | 'decede', date: Date): ResultatOperation<void> {
    if (!this.estActive) {
      return ResultatOperation.echec('Ce membre a déjà quitté la vague');
    }
    this.statut = motif;
    this.quitteLe = date;
    return ResultatOperation.ok();
  }

  /** Place figée par la publication du classement (ou un échange de rangs validé). */
  fixerOrdre(ordrePassage: number, scorePriorite: number | null): void {
    this.ordrePassage = ordrePassage;
    if (scorePriorite !== null) {
      this.scorePriorite = scorePriorite;
    }
  }

  get aBouffe(): boolean {
    return this.beneficiaireLe !== null;
  }

  /** Échéance de la cotisation n° `numero` (1 à 12) : un mois d'écart entre chaque. */
  echeance(numero: number): Date {
    return ajouterMois(this.rejointLe, numero - 1);
  }

  /** Nombre de cotisations qui devraient déjà être payées à la date donnée. */
  cotisationsAttendues(maintenant: Date): number {
    let attendues = 0;
    while (attendues < COTISATIONS_PAR_MEMBRE && this.echeance(attendues + 1) <= maintenant) {
      attendues++;
    }
    return attendues;
  }

  marquerBeneficiaire(date: Date): ResultatOperation<void> {
    if (this.aBouffe) {
      return ResultatOperation.echec('Ce membre a déjà reçu la cagnotte dans cette vague');
    }
    this.beneficiaireLe = date;
    return ResultatOperation.ok();
  }
}

/**
 * Ordre de passage d'une participation : sa place au classement publié, sinon
 * (classement pas encore publié, ou arrivée après la publication) son
 * ancienneté, derrière les membres classés.
 */
export function cleOrdrePassage(participation: ParticipationTontine): number {
  return participation.ordrePassage ?? 1000 + participation.rang;
}

/**
 * Le prochain à bouffer : le premier, dans l'ordre de passage, des membres
 * actifs qui n'ont pas encore reçu la cagnotte et dont les droits ne sont pas
 * suspendus (`suspendus` : ids des participations en retard de plus de 30 jours).
 */
export function prochainBeneficiaire(
  participations: ParticipationTontine[],
  suspendus: ReadonlySet<string> = new Set(),
): ParticipationTontine | null {
  const enAttente = participations
    .filter((p) => p.estActive && !p.aBouffe && !suspendus.has(p.id!))
    .sort((a, b) => cleOrdrePassage(a) - cleOrdrePassage(b));
  return enAttente[0] ?? null;
}

/**
 * Place de chaque membre ACTIF dans l'ordre de passage, de 1 à n (les membres
 * sortis n'y figurent pas) : c'est le « rang » montré aux membres.
 */
export function placesDePassage(participations: ParticipationTontine[]): Map<string, number> {
  return new Map(
    participations
      .filter((p) => p.estActive)
      .sort((a, b) => cleOrdrePassage(a) - cleOrdrePassage(b))
      .map((p, index) => [p.id!, index + 1]),
  );
}

/** Reste-t-il quelqu'un qui doit encore bouffer (droits suspendus compris) ? */
export function resteDesBeneficiaires(participations: ParticipationTontine[]): boolean {
  return participations.some((p) => p.estActive && !p.aBouffe);
}
