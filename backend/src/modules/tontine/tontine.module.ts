import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TontineController } from './interface/tontine.controller';
import { GarantiesTontineController } from './interface/garanties-tontine.controller';
import { CreerGroupeTontineUseCase } from './application/creer-groupe-tontine.use-case';
import { RejoindreTontineUseCase } from './application/rejoindre-tontine.use-case';
import { CotiserUseCase } from './application/cotiser.use-case';
import { ConfirmerCotisationUseCase } from './application/confirmer-cotisation.use-case';
import { CloturerToursUseCase } from './application/cloturer-tours.use-case';
import { VerserCagnotteUseCase } from './application/verser-cagnotte.use-case';
import { DesignerResponsableUseCase } from './application/designer-responsable.use-case';
import { DefinirFraisRetraitUseCase } from './application/definir-frais-retrait.use-case';
import { ConsulterMaTontineUseCase } from './application/consulter-ma-tontine.use-case';
import { ConsulterTableauDeBordVagueUseCase } from './application/consulter-tableau-de-bord-vague.use-case';
import { NotifierMembreTontineService } from './application/notifier-membre-tontine.service';
import { ParticipationActiveService } from './application/participation-active.service';
import { AffectationVagueService } from './application/affectation-vague.service';
import { FondsReserveService } from './application/fonds-reserve.service';
import { HistoriqueMembreTontineService } from './application/historique-membre-tontine.service';
import { ClassementVagueService } from './application/classement-vague.service';
import { SortieMembreTontineUseCase } from './application/sortie-membre-tontine.use-case';
import { PrioriteTontineUseCase } from './application/priorite-tontine.use-case';
import { ReclamationsTontineUseCase } from './application/reclamations-tontine.use-case';
import { RemboursementsTontineUseCase } from './application/remboursements-tontine.use-case';
import { RelancesTontineService } from './application/relances-tontine.service';
import { NotesParrainTontineService } from './application/notes-parrain-tontine.service';
import {
  DeclarationUrgenceRepositoryPort,
  EchangeRangTontineRepositoryPort,
  MouvementCaisseTontineRepositoryPort,
  MouvementFondsReserveRepositoryPort,
  NoteParrainTontineRepositoryPort,
  RecommandationTontineRepositoryPort,
  ReclamationTontineRepositoryPort,
  RelanceTontineRepositoryPort,
  RemboursementTontineRepositoryPort,
} from './domaine/garanties.repository.ports';
import { ENTITES_GARANTIES_TONTINE } from './infrastructure/garanties.orm-entities';
import {
  DeclarationUrgencePostgresRepository,
  EchangeRangTontinePostgresRepository,
  MouvementCaisseTontinePostgresRepository,
  MouvementFondsReservePostgresRepository,
  NoteParrainTontinePostgresRepository,
  RecommandationTontinePostgresRepository,
  ReclamationTontinePostgresRepository,
  RelanceTontinePostgresRepository,
  RemboursementTontinePostgresRepository,
} from './infrastructure/garanties.postgres.repositories';
import { GroupeTontineRepositoryPort } from './domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from './domaine/participation-tontine.repository.port';
import { CotisationTontineRepositoryPort } from './domaine/cotisation-tontine.repository.port';
import { TourTontineRepositoryPort } from './domaine/tour-tontine.repository.port';
import { InscriptionAttenteTontineRepositoryPort } from './domaine/inscription-attente-tontine.repository.port';
import { FraisRetraitTontineRepositoryPort } from './domaine/frais-retrait-tontine.repository.port';
import { NotificationTontineRepositoryPort } from './domaine/notification-tontine.repository.port';
import { NotificateurTontinePort } from './domaine/notificateur-tontine.port';
import { GroupeTontineOrmEntity } from './infrastructure/groupe-tontine.orm-entity';
import { ParticipationTontineOrmEntity } from './infrastructure/participation-tontine.orm-entity';
import { CotisationTontineOrmEntity } from './infrastructure/cotisation-tontine.orm-entity';
import { TourTontineOrmEntity } from './infrastructure/tour-tontine.orm-entity';
import { InscriptionAttenteTontineOrmEntity } from './infrastructure/inscription-attente-tontine.orm-entity';
import { FraisRetraitTontineOrmEntity } from './infrastructure/frais-retrait-tontine.orm-entity';
import { NotificationTontineOrmEntity } from './infrastructure/notification-tontine.orm-entity';
import { GroupeTontinePostgresRepository } from './infrastructure/groupe-tontine.postgres.repository';
import { ParticipationTontinePostgresRepository } from './infrastructure/participation-tontine.postgres.repository';
import { CotisationTontinePostgresRepository } from './infrastructure/cotisation-tontine.postgres.repository';
import { TourTontinePostgresRepository } from './infrastructure/tour-tontine.postgres.repository';
import { InscriptionAttenteTontinePostgresRepository } from './infrastructure/inscription-attente-tontine.postgres.repository';
import { FraisRetraitTontinePostgresRepository } from './infrastructure/frais-retrait-tontine.postgres.repository';
import { NotificationTontinePostgresRepository } from './infrastructure/notification-tontine.postgres.repository';
import { NotificateurTontineWhatsAppSimule } from './infrastructure/notificateur-tontine-whatsapp.simule';
import { AbonnementPaiementsTontine } from './infrastructure/abonnement-paiements-tontine';
import { AdhesionModule } from '../adhesion/adhesion.module';
import { PaiementsModule } from '../paiements/paiements.module';
import { GamificationModule } from '../gamification/gamification.module';
import { GouvernanceModule } from '../gouvernance/gouvernance.module';
import { ReseauMlmModule } from '../reseau-mlm/reseau-mlm.module';

/**
 * Module 4 — Tontine, par vagues de 11 membres maximum d'un même niveau (voir
 * domaine/groupe-tontine.ts pour les règles). Dépend d'Adhésion (niveaux,
 * membres), de Paiements (encaissement des cotisations, et abonnement au
 * callback pour les confirmer automatiquement), de Gamification (coins
 * "tontine sans échec"), de Gouvernance (journal d'audit) et du Réseau MLM
 * (parrains, pour le Score de Priorité et les relances).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      GroupeTontineOrmEntity,
      ParticipationTontineOrmEntity,
      CotisationTontineOrmEntity,
      TourTontineOrmEntity,
      InscriptionAttenteTontineOrmEntity,
      FraisRetraitTontineOrmEntity,
      NotificationTontineOrmEntity,
      ...ENTITES_GARANTIES_TONTINE,
    ]),
    AdhesionModule,
    PaiementsModule,
    GamificationModule,
    GouvernanceModule,
    // Parrain MLM : critère 5 du Score de Priorité et 3e niveau de relance.
    ReseauMlmModule,
  ],
  controllers: [TontineController, GarantiesTontineController],
  providers: [
    CreerGroupeTontineUseCase,
    RejoindreTontineUseCase,
    CotiserUseCase,
    ConfirmerCotisationUseCase,
    CloturerToursUseCase,
    VerserCagnotteUseCase,
    DesignerResponsableUseCase,
    DefinirFraisRetraitUseCase,
    ConsulterMaTontineUseCase,
    ConsulterTableauDeBordVagueUseCase,
    NotifierMembreTontineService,
    ParticipationActiveService,
    AffectationVagueService,
    AbonnementPaiementsTontine,
    // Garanties (section 3.6 du mémoire)
    FondsReserveService,
    HistoriqueMembreTontineService,
    ClassementVagueService,
    SortieMembreTontineUseCase,
    PrioriteTontineUseCase,
    ReclamationsTontineUseCase,
    RemboursementsTontineUseCase,
    RelancesTontineService,
    NotesParrainTontineService,
    // Le domaine/application dépend des PORTS (abstraits), jamais des implémentations.
    { provide: GroupeTontineRepositoryPort, useClass: GroupeTontinePostgresRepository },
    { provide: ParticipationTontineRepositoryPort, useClass: ParticipationTontinePostgresRepository },
    { provide: CotisationTontineRepositoryPort, useClass: CotisationTontinePostgresRepository },
    { provide: TourTontineRepositoryPort, useClass: TourTontinePostgresRepository },
    { provide: InscriptionAttenteTontineRepositoryPort, useClass: InscriptionAttenteTontinePostgresRepository },
    { provide: FraisRetraitTontineRepositoryPort, useClass: FraisRetraitTontinePostgresRepository },
    { provide: NotificationTontineRepositoryPort, useClass: NotificationTontinePostgresRepository },
    { provide: NotificateurTontinePort, useClass: NotificateurTontineWhatsAppSimule },
    { provide: MouvementFondsReserveRepositoryPort, useClass: MouvementFondsReservePostgresRepository },
    { provide: MouvementCaisseTontineRepositoryPort, useClass: MouvementCaisseTontinePostgresRepository },
    { provide: RemboursementTontineRepositoryPort, useClass: RemboursementTontinePostgresRepository },
    { provide: RelanceTontineRepositoryPort, useClass: RelanceTontinePostgresRepository },
    { provide: DeclarationUrgenceRepositoryPort, useClass: DeclarationUrgencePostgresRepository },
    { provide: RecommandationTontineRepositoryPort, useClass: RecommandationTontinePostgresRepository },
    { provide: NoteParrainTontineRepositoryPort, useClass: NoteParrainTontinePostgresRepository },
    { provide: EchangeRangTontineRepositoryPort, useClass: EchangeRangTontinePostgresRepository },
    { provide: ReclamationTontineRepositoryPort, useClass: ReclamationTontinePostgresRepository },
  ],
  // Pour l'espace membre (niveaux du membre, retards de ses filleuls, activité) et l'espace admin
  // (bénéficiaires, membres en vague) — voir EspaceMembreModule et EspaceAdminModule.
  exports: [
    ParticipationActiveService,
    GroupeTontineRepositoryPort,
    ParticipationTontineRepositoryPort,
    CotisationTontineRepositoryPort,
    TourTontineRepositoryPort,
    InscriptionAttenteTontineRepositoryPort,
    MouvementCaisseTontineRepositoryPort,
  ],
})
export class TontineModule {}
