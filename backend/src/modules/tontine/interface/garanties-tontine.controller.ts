import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../identite-acces/interface/jwt-auth.guard';
import { UtilisateurCourant } from '../../identite-acces/interface/utilisateur-courant.decorator';
import { Utilisateur } from '../../identite-acces/domaine/utilisateur';
import { AdminSecretGuard } from '../../../commun/gardes/admin-secret.guard';
import { NiveauAdhesionRepositoryPort } from '../../adhesion/domaine/niveau-adhesion.repository.port';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { ParticipationActiveService } from '../application/participation-active.service';
import { ClassementVagueService, LigneClassement } from '../application/classement-vague.service';
import { PrioriteTontineUseCase } from '../application/priorite-tontine.use-case';
import { SortieMembreTontineUseCase, BilanSortie } from '../application/sortie-membre-tontine.use-case';
import { ReclamationsTontineUseCase } from '../application/reclamations-tontine.use-case';
import { RemboursementsTontineUseCase } from '../application/remboursements-tontine.use-case';
import { RelancesTontineService } from '../application/relances-tontine.service';
import { NotesParrainTontineService } from '../application/notes-parrain-tontine.service';
import { FondsReserveService } from '../application/fonds-reserve.service';
import { DeclarationUrgence, EchangeRangTontine, RecommandationTontine } from '../domaine/priorite-tontine';
import { ReclamationTontine } from '../domaine/reclamation-tontine';
import { RemboursementTontine } from '../domaine/remboursement-tontine';
import { NoteParrainTontine } from '../domaine/note-parrain-tontine';
import {
  DeciderEchangeDto,
  DeciderReclamationDto,
  DeciderUrgenceDto,
  DeciderVetoDto,
  DeclarerUrgenceDto,
  DemissionDto,
  DeposerReclamationDto,
  DesignerParrainDto,
  IndemniteDto,
  NoterFilleulDto,
  PoserVetoDto,
  ProposerEchangeDto,
  RepondreEchangeDto,
} from './dto/garanties.dto';

type RequeteAdmin = { adminId?: string };

const versReponseUrgence = (u: DeclarationUrgence) => ({
  id: u.id,
  waveId: u.groupeId,
  memberId: u.membreId,
  type: u.type,
  description: u.description,
  proofUrl: u.justificatifUrl,
  status: u.statut,
  submittedAt: u.creeLe,
  decidedAt: u.decideeLe,
});

const versReponseVote = (v: RecommandationTontine) => ({
  id: v.id,
  waveId: v.groupeId,
  voterMemberId: v.votantMembreId,
  candidateMemberId: v.candidatMembreId,
  kind: v.nature === 'veto' ? 'veto' : 'recommendation',
  reason: v.motif,
  vetoStatus: v.statutVeto,
  createdAt: v.creeLe,
});

/** La note du mentor-parrain (critère 5), avec son état à cet instant. */
const versReponseNoteParrain = (n: NoteParrainTontine, maintenant = new Date()) => ({
  id: n.id,
  waveId: n.groupeId,
  memberId: n.filleulMembreId,
  sponsorMemberId: n.parrainMembreId,
  status: ({ en_attente: 'pending', notee: 'rated', expiree: 'expired' } as const)[n.etat(maintenant)],
  requestedAt: n.demandeeLe,
  dueAt: n.echeanceLe,
  ratedAt: n.noteeLe,
  ratings: n.notes
    ? {
        reliability: n.notes.fiabilite,
        commitment: n.notes.engagement,
        teamwork: n.notes.espritEquipe,
        integrity: n.notes.integrite,
      }
    : null,
  average: n.moyenne,
});

const versReponseEchange = (e: EchangeRangTontine) => ({
  id: e.id,
  waveId: e.groupeId,
  requesterParticipationId: e.demandeurParticipationId,
  partnerParticipationId: e.partenaireParticipationId,
  status: e.statut,
  createdAt: e.creeLe,
  decidedAt: e.decideLe,
});

const versReponseReclamation = (r: ReclamationTontine) => ({
  id: r.id,
  waveId: r.groupeId,
  roundId: r.tourId,
  memberId: r.membreId,
  reason: r.motif,
  description: r.description,
  status: r.statut,
  decision: r.decision,
  submittedAt: r.creeLe,
  decidedAt: r.decideeLe,
});

const versReponseRemboursement = (r: RemboursementTontine) => ({
  id: r.id,
  waveId: r.groupeId,
  participationId: r.participationId,
  memberId: r.membreId,
  reason: r.motif,
  beneficiary: r.beneficiaire,
  amount: r.montant,
  status: r.statut,
  firstSignedBy: r.premierSignataireId,
  createdAt: r.creeLe,
  paidOutAt: r.verseLe,
});

const versReponseSortie = (b: BilanSortie) => ({
  participationId: b.participation.id,
  status: b.participation.statut,
  leftAt: b.participation.quitteLe,
  debt: b.dette,
  refund: b.remboursement ? versReponseRemboursement(b.remboursement) : null,
});

/**
 * Garanties de la Tontine Royale (section 3.6 du mémoire) : Score de
 * Priorité et classement, urgences, notes des parrains et vetos, échanges de rangs,
 * démission, décès, réclamations, Fonds de Réserve, relances et double
 * signature des versements.
 */
@ApiTags('tontine')
@Controller('tontine')
export class GarantiesTontineController {
  constructor(
    private readonly classement: ClassementVagueService,
    private readonly priorite: PrioriteTontineUseCase,
    private readonly sorties: SortieMembreTontineUseCase,
    private readonly reclamations: ReclamationsTontineUseCase,
    private readonly remboursements: RemboursementsTontineUseCase,
    private readonly relances: RelancesTontineService,
    private readonly notesParrain: NotesParrainTontineService,
    private readonly fondsReserve: FondsReserveService,
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participationActive: ParticipationActiveService,
    private readonly niveaux: NiveauAdhesionRepositoryPort,
    private readonly membres: MembreRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
  ) {}

  // ——— Membre ———

  @Get('ma-tontine/classement')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiQuery({ name: 'levelCode', required: false })
  @ApiOperation({ summary: 'Classement de ma vague : ordre de passage et Score de Priorité de chacun (le mien détaillé)' })
  async monClassement(@UtilisateurCourant() utilisateur: Utilisateur, @Query('levelCode') codeNiveau?: string) {
    const active = await this.participationActive.trouver(utilisateur.id!, await this.niveauDuMembre(utilisateur.id!, codeNiveau));
    if (!active) throw new NotFoundException('Vous ne faites partie d’aucune vague en cours à ce niveau');
    const lignes = await this.classement.calculer(active.groupe);
    const urgence = await this.priorite.maDerniereUrgence(active.groupe.id!, utilisateur.id!);
    const noteParrain = await this.notesParrain.demandeDe(active.participation.id!);
    return {
      waveId: active.groupe.id,
      published: Boolean(active.groupe.classementPublieLe),
      publishedAt: active.groupe.classementPublieLe,
      ranking: await this.versReponseClassement(lignes, utilisateur.id!),
      // Ma dernière urgence déclarée dans cette vague (null si aucune), pour en suivre la validation.
      myUrgency: urgence ? versReponseUrgence(urgence) : null,
      // Où en est la note de mon mentor-parrain (null si je n'ai pas de parrain, ou pas encore de demande).
      mySponsorRating: noteParrain
        ? { ...versReponseNoteParrain(noteParrain), sponsorName: await this.notesParrain.nom(noteParrain.parrainMembreId) }
        : null,
    };
  }

  @Post('urgences')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Déclarer une urgence documentée (critère 1 du Score de Priorité, avant la publication du classement)' })
  async declarerUrgence(@UtilisateurCourant() utilisateur: Utilisateur, @Body() dto: DeclarerUrgenceDto) {
    const urgence = await this.priorite.declarerUrgence({
      membreId: utilisateur.id!,
      niveauId: await this.niveauDuMembre(utilisateur.id!, dto.levelCode),
      type: dto.type,
      description: dto.description,
      justificatifUrl: dto.proofUrl,
    });
    return versReponseUrgence(urgence);
  }

  @Post('vetos')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Poser un veto motivé sur un membre de ma vague (critère 5, −5 points s’il est reconnu valide)' })
  async poserVeto(@UtilisateurCourant() utilisateur: Utilisateur, @Body() dto: PoserVetoDto) {
    const veto = await this.priorite.poserVeto({
      membreId: utilisateur.id!,
      niveauId: await this.niveauDuMembre(utilisateur.id!, dto.levelCode),
      candidatMembreId: dto.candidateMemberId,
      motif: dto.reason,
    });
    return versReponseVote(veto);
  }

  @Get('notes-parrain')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Les demandes de note reçues en tant que mentor-parrain (critère 5), les plus récentes d’abord' })
  async mesDemandesDeNote(@UtilisateurCourant() utilisateur: Utilisateur) {
    const demandes = await this.notesParrain.mesDemandes(utilisateur.id!);
    return demandes.map(({ demande, filleulNom, vagueNumero }) => ({
      ...versReponseNoteParrain(demande),
      memberName: filleulNom,
      waveNumber: vagueNumero,
    }));
  }

  @Post('notes-parrain/executer')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  // Déclarée avant 'notes-parrain/:id' : sinon "executer" serait pris pour un identifiant.
  @ApiOperation({ summary: 'Créer les demandes de note manquantes et envoyer les rappels dus, sans attendre le passage horaire (Administrateur)' })
  executerNotesParrain() {
    return this.notesParrain.executer();
  }

  @Post('notes-parrain/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Noter mon filleul de 0 à 10 sur quatre qualités, dans les 72 h (critère 5)' })
  async noterFilleul(
    @UtilisateurCourant() utilisateur: Utilisateur,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: NoterFilleulDto,
  ) {
    const note = await this.notesParrain.noter(utilisateur.id!, id, {
      fiabilite: dto.reliability,
      engagement: dto.commitment,
      espritEquipe: dto.teamwork,
      integrite: dto.integrity,
    });
    return versReponseNoteParrain(note);
  }

  @Post('echanges')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Proposer à un membre de ma vague d’échanger nos rangs (après la publication du classement)' })
  async proposerEchange(@UtilisateurCourant() utilisateur: Utilisateur, @Body() dto: ProposerEchangeDto) {
    const niveauId = await this.niveauDuMembre(utilisateur.id!, dto.levelCode);
    return versReponseEchange(await this.priorite.proposerEchange(utilisateur.id!, niveauId, dto.partnerMemberId));
  }

  @Post('echanges/:id/reponse')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accepter (co-signer) ou refuser un échange de rangs proposé' })
  async repondreEchange(
    @UtilisateurCourant() utilisateur: Utilisateur,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RepondreEchangeDto,
  ) {
    return versReponseEchange(await this.priorite.repondreEchange(id, utilisateur.id!, dto.accept));
  }

  @Post('demission')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Quitter ma vague : avant la cagnotte, 80 % de mes cotisations me sont remboursés ; après, mes cotisations restantes restent dues',
  })
  async demissionner(@UtilisateurCourant() utilisateur: Utilisateur, @Body() dto: DemissionDto) {
    const active = await this.participationActive.trouver(utilisateur.id!, await this.niveauDuMembre(utilisateur.id!, dto.levelCode));
    if (!active || !active.participation.estActive) {
      throw new NotFoundException('Vous ne faites partie d’aucune vague en cours à ce niveau');
    }
    return versReponseSortie(await this.sorties.demissionner(active.participation.id!, utilisateur.id!));
  }

  @Post('reclamations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Contester une cagnotte de ma vague (dans les 7 jours qui suivent son attribution)' })
  async reclamer(@UtilisateurCourant() utilisateur: Utilisateur, @Body() dto: DeposerReclamationDto) {
    const reclamation = await this.reclamations.deposer({
      membreId: utilisateur.id!,
      tourId: dto.roundId,
      motif: dto.reason,
      description: dto.description,
    });
    return versReponseReclamation(reclamation);
  }

  @Get('mes-reclamations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mes réclamations et leurs décisions' })
  async mesReclamations(@UtilisateurCourant() utilisateur: Utilisateur) {
    return (await this.reclamations.listerPourMembre(utilisateur.id!)).map(versReponseReclamation);
  }

  @Post('reclamations/:id/mediation')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Contester le rejet de ma réclamation : un médiateur externe est saisi' })
  async mediation(@UtilisateurCourant() utilisateur: Utilisateur, @Param('id', ParseUUIDPipe) id: string) {
    return versReponseReclamation(await this.reclamations.demanderMediation(id, utilisateur.id!));
  }

  // ——— Administrateur ———

  @Get('vagues/:id/classement')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Classement d’une vague, Score de Priorité détaillé de chaque membre (Administrateur)' })
  async classementVague(@Param('id', ParseUUIDPipe) id: string) {
    const groupe = await this.vague(id);
    return {
      waveId: groupe.id,
      published: Boolean(groupe.classementPublieLe),
      publishedAt: groupe.classementPublieLe,
      ranking: await this.versReponseClassement(await this.classement.calculer(groupe), null),
    };
  }

  @Post('vagues/:id/classement/publier')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Publier le classement d’une vague : il est ensuite figé pour tout le cycle (Administrateur)' })
  async publierClassement(@Param('id', ParseUUIDPipe) id: string, @Req() requete: RequeteAdmin) {
    const lignes = await this.classement.publier(await this.vague(id), requete.adminId ?? null);
    return { waveId: id, published: true, ranking: await this.versReponseClassement(lignes, null) };
  }

  @Put('vagues/:id/parrain')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Désigner le parrain du groupe, qui passe avant-dernier (Administrateur, avant la publication)' })
  async designerParrain(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DesignerParrainDto) {
    const groupe = await this.vague(id);
    if (groupe.classementPublieLe) {
      throw new BadRequestException('Le classement est déjà publié : le parrain ne peut plus changer pour ce cycle');
    }
    const resultat = groupe.designerParrain(dto.memberId ?? null);
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const sauvegarde = await this.groupes.sauvegarder(groupe);
    return { waveId: sauvegarde.id, sponsorMemberId: sauvegarde.parrainMembreId };
  }

  @Get('urgences')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Urgences déclarées en attente de validation (Administrateur)' })
  async urgencesEnAttente() {
    const urgences = await this.priorite.urgencesEnAttente();
    return Promise.all(urgences.map(async (u) => ({ ...versReponseUrgence(u), memberName: await this.nomDe(u.membreId) })));
  }

  @Post('urgences/:id/decision')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Valider ou rejeter une urgence, au vu du justificatif (Administrateur)' })
  async deciderUrgence(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DeciderUrgenceDto, @Req() requete: RequeteAdmin) {
    return versReponseUrgence(await this.priorite.deciderUrgence(id, dto.status, requete.adminId ?? null));
  }

  @Get('vetos')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Vetos motivés en attente (Administrateur)' })
  async vetosEnAttente() {
    const vetos = await this.priorite.vetosEnAttente();
    return Promise.all(
      vetos.map(async (v) => ({
        ...versReponseVote(v),
        voterName: await this.nomDe(v.votantMembreId),
        candidateName: await this.nomDe(v.candidatMembreId),
      })),
    );
  }

  @Post('vetos/:id/decision')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Reconnaître un veto valide (−5 points) ou le rejeter (Administrateur)' })
  async deciderVeto(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DeciderVetoDto, @Req() requete: RequeteAdmin) {
    return versReponseVote(await this.priorite.deciderVeto(id, dto.status, requete.adminId ?? null));
  }

  @Get('echanges')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Échanges de rangs acceptés par les deux membres, à valider (Administrateur)' })
  async echangesAValider() {
    const echanges = await this.priorite.echangesAValider();
    const nomParticipation = async (id: string) => {
      const participation = await this.participations.trouverParId(id);
      return participation ? this.nomDe(participation.membreId) : 'Membre';
    };
    return Promise.all(
      echanges.map(async (e) => ({
        ...versReponseEchange(e),
        requesterName: await nomParticipation(e.demandeurParticipationId),
        partnerName: await nomParticipation(e.partenaireParticipationId),
      })),
    );
  }

  @Post('echanges/:id/decision')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Valider (définitif) ou refuser un échange de rangs (Administrateur)' })
  async deciderEchange(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DeciderEchangeDto, @Req() requete: RequeteAdmin) {
    return versReponseEchange(await this.priorite.deciderEchange(id, dto.approve, requete.adminId ?? null));
  }

  @Post('participations/:id/demission')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Enregistrer la démission d’un membre (Administrateur)' })
  async demissionAdmin(@Param('id', ParseUUIDPipe) id: string, @Req() requete: RequeteAdmin) {
    return versReponseSortie(await this.sorties.demissionner(id, requete.adminId ?? null));
  }

  @Post('participations/:id/deces')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Déclarer le décès d’un membre : son compte de tontine est gelé (Administrateur)' })
  async deces(@Param('id', ParseUUIDPipe) id: string, @Req() requete: RequeteAdmin) {
    return versReponseSortie(await this.sorties.declarerDeces(id, requete.adminId ?? null));
  }

  @Post('participations/:id/indemnite')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Enregistrer l’indemnité d’assurance reçue pour un membre décédé (Administrateur)' })
  async indemnite(@Param('id', ParseUUIDPipe) id: string, @Body() dto: IndemniteDto, @Req() requete: RequeteAdmin) {
    const bilan = await this.sorties.enregistrerIndemnite(id, dto.amount, requete.adminId ?? null);
    return {
      debt: bilan.dette,
      coveredByInsurance: bilan.couvertParAssurance,
      coveredByReserveFund: bilan.couvertParFonds,
      stillDue: bilan.resteDu,
      refund: bilan.remboursement ? versReponseRemboursement(bilan.remboursement) : null,
    };
  }

  @Get('remboursements')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Remboursements (démission, décès) à verser ou versés (Administrateur)' })
  async listerRemboursements() {
    return (await this.remboursements.lister()).map(versReponseRemboursement);
  }

  @Post('remboursements/:id/signer')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Signer un remboursement (Administrateur connecté) — deux administrateurs différents' })
  async signerRemboursement(@Param('id', ParseUUIDPipe) id: string, @Req() requete: RequeteAdmin) {
    return versReponseRemboursement(await this.remboursements.signer(id, requete.adminId));
  }

  @Get('reclamations')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Réclamations sur les cagnottes (Administrateur)' })
  async listerReclamations() {
    return (await this.reclamations.lister()).map(versReponseReclamation);
  }

  @Post('reclamations/:id/decision')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Accepter ou rejeter une réclamation, décision motivée (Administrateur)' })
  async deciderReclamation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeciderReclamationDto,
    @Req() requete: RequeteAdmin,
  ) {
    return versReponseReclamation(await this.reclamations.decider(id, dto.accept, dto.decision, requete.adminId ?? null));
  }

  @Get('fonds-reserve')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Fonds de Réserve de Solidarité : solde et derniers mouvements (Administrateur)' })
  async fonds() {
    const [solde, mouvements] = await Promise.all([this.fondsReserve.solde(), this.fondsReserve.derniersMouvements(100)]);
    return {
      balance: solde,
      movements: mouvements.map((m) => ({
        id: m.id,
        type: m.type,
        amount: m.montant,
        waveId: m.groupeId,
        participationId: m.participationId,
        contributionNumber: m.numeroCotisation,
        label: m.libelle,
        at: m.creeLe,
      })),
    };
  }

  @Get('relances')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Journal de l’escalade des retards : les relances déclenchées, les plus récentes d’abord (Administrateur)' })
  async journalRelances() {
    const lignes = await this.relances.journal();
    return lignes.map(({ relance, participation, groupe, nomMembre }) => ({
      id: relance.id,
      at: relance.creeLe,
      step: relance.etape,
      contributionNumber: relance.numeroCotisation,
      memberId: participation?.membreId ?? null,
      memberName: nomMembre,
      waveId: groupe?.id ?? null,
      waveNumber: groupe?.numero ?? null,
      levelId: groupe?.niveauId ?? null,
    }));
  }

  @Post('relances/executer')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-admin-secret', required: false })
  @ApiOperation({ summary: 'Lancer tout de suite l’escalade des retards (normalement automatique, toutes les 6 heures)' })
  async lancerRelances() {
    const bilan = await this.relances.executer();
    return { reminders: bilan.relances, reserveFundAdvances: bilan.avances, advancesNotPossible: bilan.avancesImpossibles };
  }

  // ——— Outils ———

  private async versReponseClassement(lignes: LigneClassement[], moiId: string | null) {
    const reponse = [];
    for (const [index, l] of lignes.entries()) {
      const membre = await this.membres.trouverParId(l.participation.membreId);
      const estMoi = l.participation.membreId === moiId;
      reponse.push({
        position: l.participation.ordrePassage ?? index + 1,
        participationId: l.participation.id,
        memberId: l.participation.membreId,
        name: membre?.nomComplet ?? 'Membre',
        role: l.role === 'responsable' ? 'manager' : l.role === 'parrain' ? 'sponsor' : 'member',
        score: l.participation.scorePriorite ?? l.score.total,
        // Le détail n'est montré qu'à l'intéressé et à l'administration.
        scoreDetail:
          moiId === null || estMoi
            ? {
                urgency: l.score.urgence,
                regularity: l.score.regularite,
                coins: l.score.coins,
                level: l.score.niveau,
                recommendation: l.score.recommandation,
                total: l.score.total,
              }
            : null,
        isMe: estMoi,
        receivedPayoutAt: l.participation.beneficiaireLe,
      });
    }
    return reponse;
  }

  private async nomDe(membreId: string): Promise<string> {
    return (await this.membres.trouverParId(membreId))?.nomComplet ?? 'Membre';
  }

  private async vague(id: string) {
    const groupe = await this.groupes.trouverParId(id);
    if (!groupe) throw new NotFoundException('Vague introuvable');
    return groupe;
  }

  private async niveauDuMembre(membreId: string, codeNiveau?: string): Promise<number> {
    if (codeNiveau) {
      const niveau = await this.niveaux.trouverParCode(codeNiveau);
      if (!niveau) throw new NotFoundException('Niveau inconnu');
      return niveau.id;
    }
    const membre = await this.membres.trouverParId(membreId);
    if (!membre) throw new NotFoundException('Aucune adhésion pour ce compte');
    return membre.niveauActuelId;
  }
}
