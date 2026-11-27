/**
 * Fonds de Réserve de Solidarité (FRS, compte C du mémoire) et mouvements
 * exceptionnels de la caisse d'une vague.
 *
 * Le FRS est un registre : chaque ligne augmente (contribution de 5 %,
 * pénalité, part d'une démission, remboursement d'avance) ou diminue (avance
 * d'une cotisation en retard, couverture d'une dette) le fonds. Son solde est
 * la somme des lignes.
 *
 * Quand le FRS avance une cotisation, l'argent entre dans la caisse de la
 * vague : un MouvementCaisseTontine positif l'y fait apparaître. Quand le
 * membre paie ensuite sa cotisation, l'avance est remboursée au FRS et le
 * mouvement inverse retire la somme de la caisse (sinon elle compterait deux fois).
 */

export const TYPES_MOUVEMENT_FONDS_RESERVE = [
  'contribution',
  'penalite',
  'demission',
  'avance',
  'remboursement_avance',
  'couverture_dette',
] as const;
export type TypeMouvementFondsReserve = (typeof TYPES_MOUVEMENT_FONDS_RESERVE)[number];

export class MouvementFondsReserve {
  constructor(
    public readonly id: string | undefined,
    public readonly type: TypeMouvementFondsReserve,
    /** Positif : le fonds augmente ; négatif : il diminue. */
    public readonly montant: number,
    public readonly groupeId: string | null,
    public readonly participationId: string | null,
    public readonly numeroCotisation: number | null,
    public readonly libelle: string,
    public readonly creeLe: Date,
  ) {}

  static creer(params: {
    type: TypeMouvementFondsReserve;
    montant: number;
    groupeId?: string | null;
    participationId?: string | null;
    numeroCotisation?: number | null;
    libelle: string;
  }): MouvementFondsReserve {
    return new MouvementFondsReserve(
      undefined,
      params.type,
      params.montant,
      params.groupeId ?? null,
      params.participationId ?? null,
      params.numeroCotisation ?? null,
      params.libelle,
      new Date(),
    );
  }
}

export const TYPES_MOUVEMENT_CAISSE = [
  'avance_fonds_reserve',
  'remboursement_avance',
  'sortie_demission',
  'sortie_deces',
  'indemnite_assurance',
  'couverture_fonds_reserve',
] as const;
export type TypeMouvementCaisse = (typeof TYPES_MOUVEMENT_CAISSE)[number];

export class MouvementCaisseTontine {
  constructor(
    public readonly id: string | undefined,
    public readonly groupeId: string,
    public readonly type: TypeMouvementCaisse,
    /** Positif : la caisse augmente ; négatif : elle diminue. */
    public readonly montant: number,
    public readonly participationId: string | null,
    public readonly numeroCotisation: number | null,
    public readonly libelle: string,
    public readonly creeLe: Date,
  ) {}

  static creer(params: {
    groupeId: string;
    type: TypeMouvementCaisse;
    montant: number;
    participationId?: string | null;
    numeroCotisation?: number | null;
    libelle: string;
  }): MouvementCaisseTontine {
    return new MouvementCaisseTontine(
      undefined,
      params.groupeId,
      params.type,
      params.montant,
      params.participationId ?? null,
      params.numeroCotisation ?? null,
      params.libelle,
      new Date(),
    );
  }
}

/** Cotisations avancées par le FRS et pas encore remboursées, dans les mouvements de caisse d'une vague. */
export function avancesEnCours(mouvements: MouvementCaisseTontine[]): MouvementCaisseTontine[] {
  const remboursees = new Set(
    mouvements
      .filter((m) => m.type === 'remboursement_avance')
      .map((m) => `${m.participationId}:${m.numeroCotisation}`),
  );
  return mouvements.filter(
    (m) => m.type === 'avance_fonds_reserve' && !remboursees.has(`${m.participationId}:${m.numeroCotisation}`),
  );
}
