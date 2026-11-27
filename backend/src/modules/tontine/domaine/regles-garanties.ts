/**
 * Règles de la Tontine Royale tirées du mémoire DBC (section 3.6 « Sécurité,
 * garanties & légitimité » et cahier des charges technique), validées avec
 * l'équipe DBC le 17/10/2026 :
 *  - Fonds de Réserve de Solidarité (FRS) : 5 % de chaque cotisation, AJOUTÉS
 *    au dépôt du membre — la cagnotte promise (11 × cotisation) reste intacte ;
 *  - pénalités de retard (tableau XXIII) et escalade en 5 niveaux (3.6.6) ;
 *  - ordre de passage par Score de Priorité DBC sur 100 points (3.6.7) ;
 *  - démission avant la cagnotte : 80 % remboursés, 20 % répartis (3.6.6 c).
 *
 * Fonctions pures, sans accès aux données : les cas d'utilisation leur
 * fournissent l'historique nécessaire.
 */

const JOUR_MS = 24 * 60 * 60 * 1000;

/** Nombre de jours entiers écoulés depuis l'échéance (0 si payé à temps). */
export function joursDeRetard(echeance: Date, date: Date): number {
  return Math.max(0, Math.floor((date.getTime() - echeance.getTime()) / JOUR_MS));
}

// ---------------------------------------------------------------- FRS

/** Part de chaque cotisation versée au Fonds de Réserve de Solidarité. */
export const TAUX_FONDS_RESERVE = 0.05;

export function contributionFondsReserve(cotisation: number): number {
  return Math.round(cotisation * TAUX_FONDS_RESERVE);
}

// ---------------------------------------------------------------- Pénalités

/** À partir du 3e retard, la pénalité de récidive s'applique (tableau XXIII). */
export const RETARDS_AVANT_RECIDIVE = 2;

/** Au-delà de ce retard, les droits du membre sont suspendus : il ne peut pas recevoir la cagnotte. */
export const JOURS_AVANT_SUSPENSION = 30;

export interface PenaliteRetard {
  taux: number;
  montant: number;
  /** "recidive" : 3e retard ou plus — le Comité de Gouvernance est saisi. */
  gravite: 'aucune' | 'court' | 'moyen' | 'long' | 'grave' | 'recidive';
}

/**
 * Pénalité due sur une cotisation payée `jours` jours après son échéance.
 * `retardsPrecedents` : retards déjà enregistrés pour ce membre (toutes vagues).
 */
export function penaliteRetard(jours: number, retardsPrecedents: number, cotisation: number): PenaliteRetard {
  if (jours <= 0) {
    return { taux: 0, montant: 0, gravite: 'aucune' };
  }
  const palier = ((): { taux: number; gravite: PenaliteRetard['gravite'] } => {
    if (retardsPrecedents >= RETARDS_AVANT_RECIDIVE) return { taux: 0.8, gravite: 'recidive' };
    if (jours > 30) return { taux: 0.5, gravite: 'grave' };
    if (jours > 15) return { taux: 0.4, gravite: 'long' };
    if (jours > 7) return { taux: 0.3, gravite: 'moyen' };
    return { taux: 0.2, gravite: 'court' };
  })();
  return { ...palier, montant: Math.round(cotisation * palier.taux) };
}

// ---------------------------------------------------------------- Escalade

/**
 * Escalade d'un retard de cotisation (3.6.6 a) :
 *  J+1 à J+3   rappel automatique au membre ;
 *  J+4 à J+7   le responsable de la vague (Community Manager) le contacte ;
 *  J+8 à J+15  son parrain est alerté ;
 *  J+16 à J+21 caution solidaire : toute la vague est informée ;
 *  J+22 et +   le Fonds de Réserve avance la cotisation pour ne pas bloquer le cycle.
 */
export const ETAPES_RELANCE = ['rappel', 'responsable', 'parrain', 'caution', 'fonds_reserve'] as const;
export type EtapeRelance = (typeof ETAPES_RELANCE)[number];

export function etapeRelance(jours: number): EtapeRelance | null {
  if (jours < 1) return null;
  if (jours <= 3) return 'rappel';
  if (jours <= 7) return 'responsable';
  if (jours <= 15) return 'parrain';
  if (jours <= 21) return 'caution';
  return 'fonds_reserve';
}

// ---------------------------------------------------------------- Score de Priorité DBC

/** Critère 1 — urgence vérifiée et documentée (30 points), validée par l'administration. */
export const TYPES_URGENCE = [
  'investissement_productif',
  'dette_urgente',
  'opportunite_datee',
  'besoin_non_productif',
  'besoin_futur',
] as const;
export type TypeUrgence = (typeof TYPES_URGENCE)[number];

const POINTS_URGENCE: Record<TypeUrgence, number> = {
  investissement_productif: 30,
  dette_urgente: 25,
  opportunite_datee: 20,
  besoin_non_productif: 15,
  besoin_futur: 5,
};

export function noteUrgence(urgenceValidee: TypeUrgence | null): number {
  return urgenceValidee ? POINTS_URGENCE[urgenceValidee] : 0;
}

/** Une cotisation passée du membre, pour le critère de régularité. */
export interface HistoriquePaiement {
  /** Jours de retard au paiement (0 = à temps). */
  joursRetard: number;
}

/**
 * Critère 2 — régularité de paiement (25 points), calculée sur tout
 * l'historique du membre. Un retard en cours (échéance passée, non payée)
 * ramène la note à 0.
 */
export function noteRegularite(historique: HistoriquePaiement[], retardEnCours: boolean): number {
  if (retardEnCours) return 0;
  const retards = historique.filter((h) => h.joursRetard > 0);
  if (retards.length === 0) return 25;
  const courts = retards.filter((h) => h.joursRetard < 7).length;
  const moyens = retards.filter((h) => h.joursRetard >= 7 && h.joursRetard <= 15).length;
  const longs = retards.length - courts - moyens;
  if (longs === 0 && moyens === 0 && courts === 1) return 20;
  if (longs === 0 && moyens === 0 && courts === 2) return 15;
  if (longs === 0 && (retards.length === 3 || (moyens === 1 && retards.length === 1))) return 10;
  return 5;
}

/** Critère 3 — engagement communautaire via les DBC Coins (20 points). */
export function noteCoins(solde: number): number {
  if (solde >= 1000) return 20;
  if (solde >= 500) return 15;
  if (solde >= 200) return 10;
  if (solde >= 50) return 5;
  return 0;
}

/** Ancienneté sous laquelle un membre est en période probatoire (critère 4). */
export const MOIS_PROBATOIRES = 2;

/**
 * Critère 4 — ancienneté et niveau DBC (15 points). `rangNiveau` : 1 (Starter)
 * à 8 (Légende).
 */
export function noteNiveau(rangNiveau: number, probatoire: boolean): number {
  if (probatoire) return 0;
  if (rangNiveau >= 5) return 15;
  if (rangNiveau >= 3) return 10;
  return 5;
}

/**
 * Critère 5 — recommandation du groupe (10 points, −5 en cas de veto validé).
 * `votesPonderes` : recommandations reçues, le parrain du candidat comptant
 * double ; `votantsPossibles` : poids total de tous ceux qui pouvaient voter.
 * Seuils du mémoire ramenés à une proportion : unanimité 10, majorité 7,
 * au moins 10 votes sur 36 (≈ 28 %) 5, sinon 3 par défaut.
 */
export function noteRecommandation(votesPonderes: number, votantsPossibles: number, vetoValide: boolean): number {
  if (vetoValide) return -5;
  if (votantsPossibles <= 0 || votesPonderes <= 0) return 3;
  const part = votesPonderes / votantsPossibles;
  if (part >= 1) return 10;
  if (part > 0.5) return 7;
  if (part >= 10 / 36) return 5;
  return 3;
}

export interface DetailScore {
  urgence: number;
  regularite: number;
  coins: number;
  niveau: number;
  recommandation: number;
  total: number;
}

export function scorePriorite(criteres: Omit<DetailScore, 'total'>): DetailScore {
  const total = criteres.urgence + criteres.regularite + criteres.coins + criteres.niveau + criteres.recommandation;
  return { ...criteres, total };
}

// ---------------------------------------------------------------- Classement

export interface CandidatClassement {
  participationId: string;
  score: number;
  /** Le parrain du groupe passe avant-dernier, le responsable dernier (règle 3). */
  role: 'membre' | 'parrain' | 'responsable';
  /** Tirage au sort pour départager les égalités (règle 5) : plus petit = passe avant. */
  tirage: number;
}

/**
 * Ordre de passage (règles d'or 2, 3 et 5) : les meilleurs scores d'abord,
 * égalités départagées par tirage au sort, puis le parrain du groupe et enfin
 * le responsable, quels que soient leurs scores.
 */
export function classerParPriorite(candidats: CandidatClassement[]): string[] {
  const ordreRole = { membre: 0, parrain: 1, responsable: 2 } as const;
  return [...candidats]
    .sort((a, b) => ordreRole[a.role] - ordreRole[b.role] || b.score - a.score || a.tirage - b.tirage)
    .map((c) => c.participationId);
}

// ---------------------------------------------------------------- Démission

export interface PartageDemission {
  /** 80 % remboursés au membre. */
  rembourse: number;
  /** 10 % au Fonds de Réserve, pour compenser la recomposition du groupe. */
  fondsReserve: number;
  /** 5 % laissés à la vague, en compensation de la perturbation. */
  groupe: number;
  /** 5 % de frais administratifs pour DBC. */
  frais: number;
}

/** Démission AVANT d'avoir reçu la cagnotte : partage des cotisations versées à la caisse. */
export function partageDemission(totalVerse: number): PartageDemission {
  const rembourse = Math.round(totalVerse * 0.8);
  const fondsReserve = Math.round(totalVerse * 0.1);
  const groupe = Math.round(totalVerse * 0.05);
  return { rembourse, fondsReserve, groupe, frais: totalVerse - rembourse - fondsReserve - groupe };
}

// ---------------------------------------------------------------- Double signature

export interface SignaturesVersement {
  premierSignataireId: string | null;
}

/**
 * Garantie n°8 : un versement (cagnotte, remboursement) exige deux signatures
 * d'administrateurs DIFFÉRENTS. Renvoie l'état après la signature de
 * `signataireId`, ou une erreur.
 */
export function signerVersement(
  etat: SignaturesVersement,
  signataireId: string | null | undefined,
): { complet: boolean; premierSignataireId: string } | { erreur: string } {
  if (!signataireId) {
    return { erreur: 'Un versement doit être signé par un administrateur connecté (le secret partagé ne suffit pas)' };
  }
  if (!etat.premierSignataireId) {
    return { complet: false, premierSignataireId: signataireId };
  }
  if (etat.premierSignataireId === signataireId) {
    return { erreur: 'La seconde signature doit venir d’un autre administrateur' };
  }
  return { complet: true, premierSignataireId: etat.premierSignataireId };
}
