import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ParticipationTontine, COTISATIONS_PAR_MEMBRE } from '../domaine/participation-tontine';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { CotisationTontineRepositoryPort } from '../domaine/cotisation-tontine.repository.port';
import { RemboursementTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { RemboursementTontine } from '../domaine/remboursement-tontine';
import { partageDemission } from '../domaine/regles-garanties';
import { FondsReserveService } from './fonds-reserve.service';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { CloturerToursUseCase } from './cloturer-tours.use-case';
import { ParrainageMlmRepositoryPort } from '../../reseau-mlm/domaine/parrainage-mlm.repository.port';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

export interface BilanSortie {
  participation: ParticipationTontine;
  /** Ce que la plateforme doit remettre (au membre ou à ses ayants droit), à verser après double signature. */
  remboursement: RemboursementTontine | null;
  /** Cotisations restant dues à la vague (membre qui avait déjà bouffé). */
  dette: number;
}

/**
 * Un membre quitte une vague (3.6.6 du mémoire) :
 *  - DÉMISSION avant la cagnotte : 80 % de ses cotisations à la caisse lui
 *    sont remboursés ; 10 % vont au Fonds de Réserve, 5 % restent à la vague,
 *    5 % de frais pour DBC. Son parrain a 30 jours pour trouver un remplaçant.
 *  - DÉMISSION après la cagnotte : ses cotisations restantes deviennent une
 *    dette immédiatement exigible (il peut toujours les payer).
 *  - DÉCÈS : le compte est gelé. Avant la cagnotte, ses cotisations sont
 *    rendues à ses ayants droit ; après, sa dette est soldée par l'indemnité
 *    d'assurance (NSIA), le Fonds de Réserve complétant si besoin, et le
 *    reliquat revient aux ayants droit.
 */
@Injectable()
export class SortieMembreTontineUseCase {
  constructor(
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly cotisations: CotisationTontineRepositoryPort,
    private readonly remboursements: RemboursementTontineRepositoryPort,
    private readonly fondsReserve: FondsReserveService,
    private readonly notifier: NotifierMembreTontineService,
    private readonly cloturerTours: CloturerToursUseCase,
    private readonly parrainages: ParrainageMlmRepositoryPort,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  async demissionner(participationId: string, acteurId: string | null): Promise<BilanSortie> {
    const { participation, groupe } = await this.charger(participationId);
    const versee = await this.verseeALaCaisse(participation);
    this.sortir(participation, 'demissionnaire');
    const sortie = await this.participations.sauvegarder(participation);

    let remboursement: RemboursementTontine | null = null;
    let dette = 0;
    if (!sortie.aBouffe) {
      const partage = partageDemission(versee);
      const reference = { groupeId: groupe.id!, participationId: sortie.id! };
      await this.fondsReserve.crediter({
        ...reference,
        type: 'demission',
        montant: partage.fondsReserve,
        libelle: `10 % des cotisations d'un démissionnaire — vague n°${groupe.numero}`,
      });
      // La part du groupe (5 %) reste dans la caisse ; le reste en sort.
      await this.fondsReserve.mouvementCaisse({
        ...reference,
        type: 'sortie_demission',
        montant: -(partage.rembourse + partage.fondsReserve + partage.frais),
        libelle: `Démission : remboursement (80 %), Fonds de Réserve (10 %) et frais (5 %)`,
      });
      remboursement = await this.creerRemboursement(sortie, 'demission', 'membre', partage.rembourse);
      await this.prevenir(sortie.membreId, groupe, `Votre démission de la vague n°${groupe.numero} est enregistrée. ${partage.rembourse} FCFA (80 % de vos cotisations) vous seront remboursés.`);
      await this.prevenirParrain(sortie.membreId, groupe, `Un de vos filleuls a quitté la vague n°${groupe.numero} : vous avez 30 jours pour trouver un remplaçant.`);
    } else {
      dette = await this.detteRestante(sortie, groupe);
      await this.prevenir(sortie.membreId, groupe, `Votre démission de la vague n°${groupe.numero} est enregistrée. Ayant déjà reçu la cagnotte, vous restez redevable de ${dette} FCFA de cotisations, exigibles immédiatement.`);
    }
    if (groupe.responsableMembreId && groupe.responsableMembreId !== sortie.membreId) {
      await this.prevenir(groupe.responsableMembreId, groupe, `Un membre a démissionné de la vague n°${groupe.numero}${dette ? ` (dette : ${dette} FCFA)` : ''}.`);
    }
    await this.auditer('demission_tontine', acteurId, sortie, { dette, rembourse: remboursement?.montant ?? 0 });
    await this.cloturerTours.executer({ groupeId: groupe.id!, exigerAuMoinsUnTour: false });
    return { participation: sortie, remboursement, dette };
  }

  async declarerDeces(participationId: string, acteurId: string | null): Promise<BilanSortie> {
    const { participation, groupe } = await this.charger(participationId);
    const versee = await this.verseeALaCaisse(participation);
    this.sortir(participation, 'decede');
    const sortie = await this.participations.sauvegarder(participation);

    let remboursement: RemboursementTontine | null = null;
    let dette = 0;
    if (!sortie.aBouffe) {
      await this.fondsReserve.mouvementCaisse({
        groupeId: groupe.id!,
        participationId: sortie.id!,
        type: 'sortie_deces',
        montant: -versee,
        libelle: 'Décès : cotisations rendues aux ayants droit',
      });
      remboursement = await this.creerRemboursement(sortie, 'deces', 'ayants_droit', versee);
    } else {
      dette = await this.detteRestante(sortie, groupe);
    }
    if (groupe.responsableMembreId && groupe.responsableMembreId !== sortie.membreId) {
      await this.prevenir(
        groupe.responsableMembreId,
        groupe,
        `Décès d'un membre de la vague n°${groupe.numero}. Son compte est gelé.` +
          (dette ? ` Sa dette (${dette} FCFA) sera soldée par l'assurance NSIA, puis le Fonds de Réserve.` : ''),
      );
    }
    await this.auditer('deces_tontine', acteurId, sortie, { dette, rembourse: remboursement?.montant ?? 0 });
    await this.cloturerTours.executer({ groupeId: groupe.id!, exigerAuMoinsUnTour: false });
    return { participation: sortie, remboursement, dette };
  }

  /**
   * L'indemnité de l'assurance (NSIA Tontines) est reçue pour un membre
   * décédé : elle solde d'abord sa dette envers la vague, le Fonds de Réserve
   * complète si elle ne suffit pas, et le reliquat revient aux ayants droit.
   */
  async enregistrerIndemnite(participationId: string, montant: number, acteurId: string | null) {
    if (!(montant > 0)) {
      throw new BadRequestException("Le montant de l'indemnité doit être positif");
    }
    const participation = await this.participations.trouverParId(participationId);
    if (!participation) throw new NotFoundException('Participation introuvable');
    if (participation.statut !== 'decede') {
      throw new BadRequestException("Une indemnité d'assurance concerne un membre décédé");
    }
    const groupe = await this.groupes.trouverParId(participation.groupeId);
    if (!groupe) throw new NotFoundException('Vague introuvable');

    const dejaCouvert = await this.fondsReserve.detteDejaCouverte(groupe.id!, participation.id!);
    const dette = Math.max(0, (await this.detteRestante(participation, groupe)) - dejaCouvert);
    const reference = { groupeId: groupe.id!, participationId: participation.id! };

    const couvertParAssurance = Math.min(montant, dette);
    await this.fondsReserve.mouvementCaisse({
      ...reference,
      type: 'indemnite_assurance',
      montant: couvertParAssurance,
      libelle: "Indemnité d'assurance : cotisations restantes d'un membre décédé",
    });
    const couvertParFonds = await this.fondsReserve.couvrirDette({
      ...reference,
      montant: dette - couvertParAssurance,
      libelle: "Le Fonds de Réserve complète l'indemnité d'assurance",
    });
    const reliquat = montant - couvertParAssurance;
    const remboursement =
      reliquat > 0 ? await this.creerRemboursement(participation, 'reliquat_assurance', 'ayants_droit', reliquat) : null;

    await this.auditer('indemnite_assurance_tontine', acteurId, participation, { montant, dette, couvertParFonds, reliquat });
    await this.cloturerTours.executer({ groupeId: groupe.id!, exigerAuMoinsUnTour: false });
    return { dette, couvertParAssurance, couvertParFonds, resteDu: dette - couvertParAssurance - couvertParFonds, remboursement };
  }

  private async charger(participationId: string): Promise<{ participation: ParticipationTontine; groupe: GroupeTontine }> {
    const participation = await this.participations.trouverParId(participationId);
    if (!participation) throw new NotFoundException('Participation introuvable');
    const groupe = await this.groupes.trouverParId(participation.groupeId);
    if (!groupe) throw new NotFoundException('Vague introuvable');
    return { participation, groupe };
  }

  private sortir(participation: ParticipationTontine, motif: 'demissionnaire' | 'decede'): void {
    const resultat = participation.sortir(motif, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
  }

  /** Cotisations payées destinées à la caisse (hors 1re, qui revient à DBC). */
  private async verseeALaCaisse(participation: ParticipationTontine): Promise<number> {
    return (await this.cotisations.listerParParticipation(participation.id!))
      .filter((c) => c.statut === 'payee' && c.destination === 'caisse')
      .reduce((total, c) => total + c.montant, 0);
  }

  /** Cotisations qui restent dues à la vague par un membre qui a déjà bouffé. */
  private async detteRestante(participation: ParticipationTontine, groupe: GroupeTontine): Promise<number> {
    if (!participation.aBouffe) return 0;
    const payees = (await this.cotisations.listerParParticipation(participation.id!)).filter((c) => c.statut === 'payee').length;
    return Math.max(0, COTISATIONS_PAR_MEMBRE - payees) * groupe.cotisationMensuelle;
  }

  private creerRemboursement(
    participation: ParticipationTontine,
    motif: RemboursementTontine['motif'],
    beneficiaire: RemboursementTontine['beneficiaire'],
    montant: number,
  ): Promise<RemboursementTontine> {
    return this.remboursements.sauvegarder(
      RemboursementTontine.creer({
        groupeId: participation.groupeId,
        participationId: participation.id!,
        membreId: participation.membreId,
        motif,
        beneficiaire,
        montant,
      }),
    );
  }

  private prevenir(membreId: string, groupe: GroupeTontine, message: string): Promise<void> {
    return this.notifier.executer({ destinataireMembreId: membreId, groupeId: groupe.id!, type: 'sortie_membre', message });
  }

  private async prevenirParrain(membreId: string, groupe: GroupeTontine, message: string): Promise<void> {
    const parrain = (await this.parrainages.listerAncetres(membreId))[0];
    if (parrain) await this.prevenir(parrain.membreId, groupe, message);
  }

  private auditer(action: string, acteurId: string | null, participation: ParticipationTontine, details: Record<string, unknown>) {
    return this.enregistrerAudit.executer({
      action,
      typeEntite: 'ParticipationTontine',
      acteurId,
      metadonnees: { participationId: participation.id, groupeId: participation.groupeId, membreId: participation.membreId, ...details },
    });
  }
}
