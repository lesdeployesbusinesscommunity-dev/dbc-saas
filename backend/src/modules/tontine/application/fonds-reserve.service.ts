import { Injectable } from '@nestjs/common';
import { calculerCaisse } from '../domaine/caisse';
import { avancesEnCours, MouvementCaisseTontine, MouvementFondsReserve, TypeMouvementFondsReserve } from '../domaine/fonds-reserve';
import { MouvementCaisseTontineRepositoryPort, MouvementFondsReserveRepositoryPort } from '../domaine/garanties.repository.ports';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';

/**
 * Fonds de Réserve de Solidarité (FRS) et caisse des vagues : toutes les
 * écritures qui touchent ces deux comptes passent par ici, pour que le fonds
 * et la caisse restent toujours cohérents.
 */
@Injectable()
export class FondsReserveService {
  constructor(
    private readonly fonds: MouvementFondsReserveRepositoryPort,
    private readonly mouvementsCaisse: MouvementCaisseTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
    private readonly tours: TourTontineRepositoryPort,
  ) {}

  solde(): Promise<number> {
    return this.fonds.solde();
  }

  /** Caisse disponible d'une vague, mouvements exceptionnels compris. */
  async caisseDeLaVague(groupeId: string): Promise<number> {
    const [cotisations, tours, mouvements] = await Promise.all([
      this.cotisations.listerParGroupe(groupeId),
      this.tours.listerParGroupe(groupeId),
      this.mouvementsCaisse.listerParGroupe(groupeId),
    ]);
    return calculerCaisse(cotisations, tours, mouvements);
  }

  /** Entrée dans le fonds : contribution de 5 %, pénalité, part d'une démission. */
  async crediter(params: {
    type: Extract<TypeMouvementFondsReserve, 'contribution' | 'penalite' | 'demission'>;
    montant: number;
    groupeId: string;
    participationId: string;
    numeroCotisation?: number | null;
    libelle: string;
  }): Promise<void> {
    if (params.montant <= 0) return;
    await this.fonds.sauvegarder(MouvementFondsReserve.creer(params));
  }

  /**
   * Le fonds avance une cotisation en retard à la caisse de la vague (5e niveau
   * d'escalade), pour que le cycle ne s'arrête pas. Renvoie faux si le fonds
   * n'a pas assez, ou si cette cotisation a déjà été avancée.
   */
  async avancerCotisation(params: {
    groupeId: string;
    participationId: string;
    numeroCotisation: number;
    montant: number;
  }): Promise<boolean> {
    const mouvements = await this.mouvementsCaisse.listerParGroupe(params.groupeId);
    const dejaAvancee = avancesEnCours(mouvements).some(
      (m) => m.participationId === params.participationId && m.numeroCotisation === params.numeroCotisation,
    );
    if (dejaAvancee || (await this.fonds.solde()) < params.montant) {
      return false;
    }
    const libelle = `Avance de la cotisation ${params.numeroCotisation} (retard de plus de 21 jours)`;
    await this.fonds.sauvegarder(MouvementFondsReserve.creer({ ...params, type: 'avance', montant: -params.montant, libelle }));
    await this.mouvementsCaisse.sauvegarder(
      MouvementCaisseTontine.creer({ ...params, type: 'avance_fonds_reserve', montant: params.montant, libelle }),
    );
    return true;
  }

  /** Le membre paie enfin une cotisation que le fonds avait avancée : le fonds récupère sa mise. */
  async rembourserAvanceSiBesoin(params: { groupeId: string; participationId: string; numeroCotisation: number }): Promise<void> {
    const avance = avancesEnCours(await this.mouvementsCaisse.listerParGroupe(params.groupeId)).find(
      (m) => m.participationId === params.participationId && m.numeroCotisation === params.numeroCotisation,
    );
    if (!avance) return;
    const libelle = `Remboursement de l'avance sur la cotisation ${params.numeroCotisation}`;
    await this.fonds.sauvegarder(
      MouvementFondsReserve.creer({ ...params, type: 'remboursement_avance', montant: avance.montant, libelle }),
    );
    await this.mouvementsCaisse.sauvegarder(
      MouvementCaisseTontine.creer({ ...params, type: 'remboursement_avance', montant: -avance.montant, libelle }),
    );
  }

  /**
   * Le fonds couvre tout ou partie d'une dette envers la vague (décès après la
   * cagnotte quand l'assurance ne suffit pas). Renvoie le montant couvert.
   */
  async couvrirDette(params: { groupeId: string; participationId: string; montant: number; libelle: string }): Promise<number> {
    const couvert = Math.min(params.montant, Math.max(0, await this.fonds.solde()));
    if (couvert <= 0) return 0;
    await this.fonds.sauvegarder(MouvementFondsReserve.creer({ ...params, type: 'couverture_dette', montant: -couvert }));
    await this.mouvementsCaisse.sauvegarder(
      MouvementCaisseTontine.creer({ ...params, type: 'couverture_fonds_reserve', montant: couvert }),
    );
    return couvert;
  }

  /** Mouvement de caisse hors fonds : sortie (démission, décès) ou entrée (indemnité d'assurance). */
  async mouvementCaisse(params: {
    groupeId: string;
    type: 'sortie_demission' | 'sortie_deces' | 'indemnite_assurance';
    montant: number;
    participationId: string;
    libelle: string;
  }): Promise<void> {
    if (params.montant === 0) return;
    await this.mouvementsCaisse.sauvegarder(MouvementCaisseTontine.creer(params));
  }

  /** Ce qui est déjà entré dans la caisse pour solder la dette d'une participation (assurance, fonds). */
  async detteDejaCouverte(groupeId: string, participationId: string): Promise<number> {
    return (await this.mouvementsCaisse.listerParGroupe(groupeId))
      .filter(
        (m) =>
          m.participationId === participationId &&
          (m.type === 'indemnite_assurance' || m.type === 'couverture_fonds_reserve'),
      )
      .reduce((total, m) => total + m.montant, 0);
  }

  derniersMouvements(limite: number): Promise<MouvementFondsReserve[]> {
    return this.fonds.lister(limite);
  }
}
