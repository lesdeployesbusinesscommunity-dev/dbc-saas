import { BadRequestException, Injectable } from '@nestjs/common';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontine } from '../domaine/participation-tontine';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { DeclarationUrgenceRepositoryPort, RecommandationTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { EchangeRangTontine } from '../domaine/priorite-tontine';
import {
  CandidatClassement,
  DetailScore,
  MOIS_PROBATOIRES,
  classerParPriorite,
  noteCoins,
  noteNiveau,
  noteRecommandation,
  noteRegularite,
  noteUrgence,
  scorePriorite,
} from '../domaine/regles-garanties';
import { ajouterMois } from '../domaine/calendrier';
import { HistoriqueMembreTontineService } from './historique-membre-tontine.service';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { TransactionCoinsRepositoryPort } from '../../gamification/domaine/transaction-coins.repository.port';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import { NiveauAdhesionRepositoryPort } from '../../adhesion/domaine/niveau-adhesion.repository.port';
import { ParrainageMlmRepositoryPort } from '../../reseau-mlm/domaine/parrainage-mlm.repository.port';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

export interface LigneClassement {
  participation: ParticipationTontine;
  role: CandidatClassement['role'];
  score: DetailScore;
}

/**
 * Ordre de passage d'une vague par le Score de Priorité DBC (3.6.7 du mémoire) :
 * calcul des 5 critères pour chaque membre actif, publication du classement
 * (figé ensuite : « ce classement est la loi du groupe »), place des membres
 * arrivés après la publication, et échanges de rangs validés.
 */
@Injectable()
export class ClassementVagueService {
  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly urgences: DeclarationUrgenceRepositoryPort,
    private readonly recommandations: RecommandationTontineRepositoryPort,
    private readonly historique: HistoriqueMembreTontineService,
    private readonly coins: TransactionCoinsRepositoryPort,
    private readonly membres: MembreRepositoryPort,
    private readonly niveaux: NiveauAdhesionRepositoryPort,
    private readonly parrainages: ParrainageMlmRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  /** Score détaillé de chaque membre actif de la vague, dans l'ordre de passage actuel. */
  async calculer(groupe: GroupeTontine, maintenant = new Date()): Promise<LigneClassement[]> {
    const participations = (await this.participations.listerParGroupe(groupe.id!)).filter((p) => p.estActive);
    const [urgences, votes, niveaux] = await Promise.all([
      this.urgences.listerParGroupe(groupe.id!),
      this.recommandations.listerParGroupe(groupe.id!),
      this.niveaux.listerTous(),
    ]);
    const rangDesNiveaux = [...niveaux].sort((a, b) => a.cotisationMensuelle - b.cotisationMensuelle).map((n) => n.id);
    const parrainDe = await this.parrainsDirects(participations.map((p) => p.membreId));

    const lignes: LigneClassement[] = [];
    for (const participation of participations) {
      const membreId = participation.membreId;
      const urgenceValidee = urgences
        .filter((u) => u.participationId === participation.id && u.statut === 'validee')
        .sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime())[0];
      const historique = await this.historique.consulter(membreId, maintenant);
      const membre = await this.membres.trouverParId(membreId);
      const probatoire = !membre?.creeLe || ajouterMois(membre.creeLe, MOIS_PROBATOIRES) > maintenant;
      const rangNiveau = membre ? rangDesNiveaux.indexOf(membre.niveauActuelId) + 1 : 1;

      // Critère 5 : chacun des autres membres actifs peut recommander ; le parrain du candidat compte double.
      const poids = (votantId: string) => (parrainDe.get(membreId) === votantId ? 2 : 1);
      const autres = participations.filter((p) => p.membreId !== membreId).map((p) => p.membreId);
      const votantsPossibles = autres.reduce((total, votant) => total + poids(votant), 0);
      const votesPonderes = votes
        .filter((v) => v.candidatMembreId === membreId && v.nature === 'recommandation' && autres.includes(v.votantMembreId))
        .reduce((total, v) => total + poids(v.votantMembreId), 0);
      const vetoValide = votes.some((v) => v.candidatMembreId === membreId && v.nature === 'veto' && v.statutVeto === 'valide');

      lignes.push({
        participation,
        role: this.role(groupe, membreId),
        score: scorePriorite({
          urgence: noteUrgence(urgenceValidee?.type ?? null),
          regularite: noteRegularite(historique.paiements, historique.retardEnCours),
          coins: noteCoins(await this.coins.dernierSolde(membreId)),
          niveau: noteNiveau(Math.max(1, rangNiveau), probatoire),
          recommandation: noteRecommandation(votesPonderes, votantsPossibles, vetoValide),
        }),
      });
    }

    if (groupe.classementPublieLe) {
      return lignes.sort((a, b) => (a.participation.ordrePassage ?? 1e9) - (b.participation.ordrePassage ?? 1e9));
    }
    const ordre = classerParPriorite(
      lignes.map((l) => ({ participationId: l.participation.id!, score: l.score.total, role: l.role, tirage: 0 })),
    );
    return ordre.map((id) => lignes.find((l) => l.participation.id === id)!);
  }

  /**
   * Publie le classement : chaque membre reçoit sa place, figée pour tout le
   * cycle (règle d'or 1). Les égalités sont départagées par tirage au sort
   * (règle 5), enregistré dans le journal d'audit.
   */
  async publier(groupe: GroupeTontine, acteurId: string | null, maintenant = new Date()): Promise<LigneClassement[]> {
    if (groupe.classementPublieLe) {
      throw new BadRequestException('Le classement de cette vague est déjà publié : il est figé pour tout le cycle');
    }
    const lignes = await this.calculer(groupe, maintenant);
    const tirages = new Map(lignes.map((l) => [l.participation.id!, Math.random()]));
    const ordre = classerParPriorite(
      lignes.map((l) => ({
        participationId: l.participation.id!,
        score: l.score.total,
        role: l.role,
        tirage: tirages.get(l.participation.id!)!,
      })),
    );

    const publiees: LigneClassement[] = [];
    for (const [index, participationId] of ordre.entries()) {
      const ligne = lignes.find((l) => l.participation.id === participationId)!;
      ligne.participation.fixerOrdre(index + 1, ligne.score.total);
      ligne.participation = await this.participations.sauvegarder(ligne.participation);
      publiees.push(ligne);
    }
    groupe.marquerClassementPublie(maintenant);
    await this.groupes.sauvegarder(groupe);

    for (const ligne of publiees) {
      await this.notifier.executer({
        destinataireMembreId: ligne.participation.membreId,
        groupeId: groupe.id!,
        type: 'classement_publie',
        message:
          `Classement de la vague n°${groupe.numero} publié : vous êtes n°${ligne.participation.ordrePassage} ` +
          `dans l'ordre de passage (Score de Priorité ${ligne.score.total}/100). Ce classement est fixé pour tout le cycle.`,
      });
    }
    await this.enregistrerAudit.executer({
      action: 'classement_tontine_publie',
      typeEntite: 'GroupeTontine',
      acteurId,
      metadonnees: {
        groupeId: groupe.id,
        ordre: publiees.map((l) => ({
          participationId: l.participation.id,
          score: l.score,
          tirage: tirages.get(l.participation.id!),
        })),
      },
    });
    return publiees;
  }

  /**
   * Un membre arrive après la publication (remplaçant d'un démissionnaire, ou
   * vague pas encore pleine) : il prend la dernière place des membres, juste
   * devant le parrain et le responsable, qui reculent d'un rang.
   */
  async integrerNouveauVenu(groupe: GroupeTontine, nouveau: ParticipationTontine): Promise<void> {
    if (!groupe.classementPublieLe) return;
    const participations = await this.participations.listerParGroupe(groupe.id!);
    const classees = participations.filter((p) => p.id !== nouveau.id && p.ordrePassage !== null);
    const meneurs = classees.filter((p) => this.role(groupe, p.membreId) !== 'membre');
    const dernierMembre = Math.max(0, ...classees.filter((p) => !meneurs.includes(p)).map((p) => p.ordrePassage!));

    nouveau.fixerOrdre(dernierMembre + 1, null);
    await this.participations.sauvegarder(nouveau);
    for (const meneur of meneurs.filter((p) => p.ordrePassage! > dernierMembre)) {
      meneur.fixerOrdre(meneur.ordrePassage! + 1, null);
      await this.participations.sauvegarder(meneur);
    }
  }

  /** Échange de rangs validé (règle d'or 4) : définitif et irrévocable. */
  async appliquerEchange(echange: EchangeRangTontine): Promise<void> {
    const a = await this.participations.trouverParId(echange.demandeurParticipationId);
    const b = await this.participations.trouverParId(echange.partenaireParticipationId);
    if (!a || !b || a.groupeId !== b.groupeId) {
      throw new BadRequestException('Participations introuvables pour cet échange');
    }
    if (a.ordrePassage === null || b.ordrePassage === null) {
      throw new BadRequestException('Le classement de la vague doit être publié avant un échange de rangs');
    }
    if (a.aBouffe || b.aBouffe || !a.estActive || !b.estActive) {
      throw new BadRequestException('Seuls deux membres actifs qui n’ont pas encore bouffé peuvent échanger leurs rangs');
    }
    const ordreA = a.ordrePassage;
    a.fixerOrdre(b.ordrePassage, null);
    b.fixerOrdre(ordreA, null);
    await this.participations.sauvegarder(a);
    await this.participations.sauvegarder(b);
  }

  private role(groupe: GroupeTontine, membreId: string): CandidatClassement['role'] {
    if (groupe.responsableMembreId === membreId) return 'responsable';
    if (groupe.parrainMembreId === membreId) return 'parrain';
    return 'membre';
  }

  /** Parrain direct (réseau MLM) de chaque membre, quand il en a un. */
  private async parrainsDirects(membreIds: string[]): Promise<Map<string, string>> {
    const parrains = new Map<string, string>();
    for (const membreId of membreIds) {
      const ancetres = await this.parrainages.listerAncetres(membreId);
      if (ancetres[0]) parrains.set(membreId, ancetres[0].membreId);
    }
    return parrains;
  }
}
