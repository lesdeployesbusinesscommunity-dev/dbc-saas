import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { ParticipationTontine } from '../domaine/participation-tontine';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import {
  DeclarationUrgenceRepositoryPort,
  EchangeRangTontineRepositoryPort,
  RecommandationTontineRepositoryPort,
} from '../domaine/garanties.repository.ports';
import { DeclarationUrgence, EchangeRangTontine, RecommandationTontine } from '../domaine/priorite-tontine';
import { TypeUrgence } from '../domaine/regles-garanties';
import { ParticipationActiveService } from './participation-active.service';
import { ClassementVagueService } from './classement-vague.service';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

/**
 * Ce qui nourrit le Score de Priorité DBC avant la publication du classement
 * (urgence, vetos), puis les échanges de rangs après.
 */
@Injectable()
export class PrioriteTontineUseCase {
  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly urgences: DeclarationUrgenceRepositoryPort,
    private readonly recommandations: RecommandationTontineRepositoryPort,
    private readonly echanges: EchangeRangTontineRepositoryPort,
    private readonly participationActive: ParticipationActiveService,
    private readonly classement: ClassementVagueService,
    private readonly notifier: NotifierMembreTontineService,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  // ——— Urgence (critère 1) ———

  async declarerUrgence(params: {
    membreId: string;
    niveauId: number;
    type: TypeUrgence;
    description: string;
    justificatifUrl?: string | null;
  }): Promise<DeclarationUrgence> {
    const { groupe, participation } = await this.maVagueAvantClassement(params.membreId, params.niveauId);
    const resultat = DeclarationUrgence.soumettre({ ...params, groupeId: groupe.id!, participationId: participation.id! });
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    return this.urgences.sauvegarder(resultat.valeur!);
  }

  async deciderUrgence(id: string, decision: 'validee' | 'rejetee', acteurId: string | null): Promise<DeclarationUrgence> {
    const urgence = await this.urgences.trouverParId(id);
    if (!urgence) throw new NotFoundException('Urgence introuvable');
    const resultat = urgence.decider(decision, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const decidee = await this.urgences.sauvegarder(urgence);
    await this.notifier.executer({
      destinataireMembreId: decidee.membreId,
      groupeId: decidee.groupeId,
      type: 'priorite',
      message:
        decision === 'validee'
          ? 'Votre urgence a été validée : elle compte dans votre Score de Priorité.'
          : "Votre urgence n'a pas été retenue (justificatif insuffisant).",
    });
    await this.auditer('urgence_tontine_examinee', acteurId, { urgenceId: decidee.id, decision });
    return decidee;
  }

  // ——— Vetos (critère 5) ———
  // La recommandation elle-même est la note du mentor-parrain (voir
  // NotesParrainTontineService) ; un membre de la vague peut seulement poser
  // un veto motivé, qui ne compte qu'une fois reconnu valide.

  async poserVeto(params: {
    membreId: string;
    niveauId: number;
    candidatMembreId: string;
    motif: string;
  }): Promise<RecommandationTontine> {
    const { groupe } = await this.maVagueAvantClassement(params.membreId, params.niveauId);
    const membres = await this.participations.listerParGroupe(groupe.id!);
    if (!membres.some((p) => p.estActive && p.membreId === params.candidatMembreId)) {
      throw new BadRequestException("Ce membre ne fait pas partie de votre vague");
    }
    const deja = (await this.recommandations.listerParGroupe(groupe.id!)).find(
      (v) => v.votantMembreId === params.membreId && v.candidatMembreId === params.candidatMembreId && v.nature === 'veto',
    );
    if (deja) return deja;
    const resultat = RecommandationTontine.creer({
      groupeId: groupe.id!,
      votantMembreId: params.membreId,
      candidatMembreId: params.candidatMembreId,
      nature: 'veto',
      motif: params.motif,
    });
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    return this.recommandations.sauvegarder(resultat.valeur!);
  }

  async deciderVeto(id: string, decision: 'valide' | 'rejete', acteurId: string | null): Promise<RecommandationTontine> {
    const veto = await this.recommandations.trouverParId(id);
    if (!veto) throw new NotFoundException('Veto introuvable');
    const resultat = veto.deciderVeto(decision);
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const decide = await this.recommandations.sauvegarder(veto);
    await this.auditer('veto_tontine_examine', acteurId, { vetoId: decide.id, decision });
    return decide;
  }

  // ——— Échanges de rangs (règle d'or 4) ———

  async proposerEchange(membreId: string, niveauId: number, partenaireMembreId: string): Promise<EchangeRangTontine> {
    const { groupe, participation } = await this.maVague(membreId, niveauId);
    if (!groupe.classementPublieLe) {
      throw new BadRequestException("Les rangs s'échangent une fois le classement publié");
    }
    const partenaire = (await this.participations.listerParGroupe(groupe.id!)).find(
      (p) => p.estActive && p.membreId === partenaireMembreId,
    );
    if (!partenaire) throw new BadRequestException("Ce membre ne fait pas partie de votre vague");
    if (participation.aBouffe || partenaire.aBouffe) {
      throw new BadRequestException('Seuls deux membres qui n’ont pas encore bouffé peuvent échanger leurs rangs');
    }
    const resultat = EchangeRangTontine.proposer({
      groupeId: groupe.id!,
      demandeurParticipationId: participation.id!,
      partenaireParticipationId: partenaire.id!,
    });
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const echange = await this.echanges.sauvegarder(resultat.valeur!);
    await this.notifier.executer({
      destinataireMembreId: partenaireMembreId,
      groupeId: groupe.id!,
      type: 'priorite',
      message: `Un membre de votre vague vous propose d'échanger vos rangs (vous n°${partenaire.ordrePassage}, lui n°${participation.ordrePassage}).`,
    });
    return echange;
  }

  /** Le partenaire co-signe l'échange (ou le refuse). */
  async repondreEchange(id: string, membreId: string, accepte: boolean): Promise<EchangeRangTontine> {
    const echange = await this.echanges.trouverParId(id);
    if (!echange) throw new NotFoundException('Échange introuvable');
    const partenaire = await this.participations.trouverParId(echange.partenaireParticipationId);
    if (partenaire?.membreId !== membreId) {
      throw new ForbiddenException("Seul le membre sollicité peut répondre à cet échange");
    }
    const resultat = echange.repondre(accepte, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    return this.echanges.sauvegarder(echange);
  }

  /** L'administration valide l'échange accepté : il devient définitif et irrévocable. */
  async deciderEchange(id: string, valide: boolean, acteurId: string | null): Promise<EchangeRangTontine> {
    const echange = await this.echanges.trouverParId(id);
    if (!echange) throw new NotFoundException('Échange introuvable');
    const resultat = echange.decider(valide, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    if (valide) {
      await this.classement.appliquerEchange(echange);
    }
    const decide = await this.echanges.sauvegarder(echange);
    for (const participationId of [echange.demandeurParticipationId, echange.partenaireParticipationId]) {
      const p = await this.participations.trouverParId(participationId);
      if (p) {
        await this.notifier.executer({
          destinataireMembreId: p.membreId,
          groupeId: echange.groupeId,
          type: 'priorite',
          message: valide
            ? `Échange de rangs validé : vous êtes désormais n°${p.ordrePassage} dans l'ordre de passage.`
            : "L'échange de rangs n'a pas été validé par l'administration.",
        });
      }
    }
    await this.auditer('echange_rang_tontine', acteurId, { echangeId: decide.id, valide });
    return decide;
  }

  /** Ma dernière déclaration d'urgence dans cette vague (pour suivre sa validation), ou null. */
  async maDerniereUrgence(groupeId: string, membreId: string): Promise<DeclarationUrgence | null> {
    const miennes = (await this.urgences.listerParGroupe(groupeId)).filter((u) => u.membreId === membreId);
    return miennes.sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime())[0] ?? null;
  }

  // ——— Listes pour l'administration ———

  urgencesEnAttente() {
    return this.urgences.listerEnAttente();
  }

  vetosEnAttente() {
    return this.recommandations.listerVetosEnAttente();
  }

  echangesAValider() {
    return this.echanges.listerAValider();
  }

  private async maVague(membreId: string, niveauId: number) {
    const active = await this.participationActive.trouver(membreId, niveauId);
    if (!active || !active.participation.estActive) {
      throw new NotFoundException('Vous ne faites partie d’aucune vague en cours à ce niveau');
    }
    return active;
  }

  /** Urgences et votes ne comptent qu'avant la publication : ensuite, le classement est figé. */
  private async maVagueAvantClassement(membreId: string, niveauId: number): Promise<{ groupe: GroupeTontine; participation: ParticipationTontine }> {
    const active = await this.maVague(membreId, niveauId);
    const groupe = (await this.groupes.trouverParId(active.groupe.id!)) ?? active.groupe;
    if (groupe.classementPublieLe) {
      throw new BadRequestException('Le classement de votre vague est déjà publié : il est figé pour tout le cycle');
    }
    return { groupe, participation: active.participation };
  }

  private auditer(action: string, acteurId: string | null, metadonnees: Record<string, unknown>) {
    return this.enregistrerAudit.executer({ action, typeEntite: 'PrioriteTontine', acteurId, metadonnees });
  }
}
