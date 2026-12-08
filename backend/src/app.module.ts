import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { SanteModule } from './modules/sante/sante.module';
import { IdentiteAccesModule } from './modules/identite-acces/identite-acces.module';
import { PaiementsModule } from './modules/paiements/paiements.module';
import { AdhesionModule } from './modules/adhesion/adhesion.module';
import { ReseauMlmModule } from './modules/reseau-mlm/reseau-mlm.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { ProgrammesModule } from './modules/programmes/programmes.module';
import { CommunauteDiasporaModule } from './modules/communaute-diaspora/communaute-diaspora.module';
import { GouvernanceModule } from './modules/gouvernance/gouvernance.module';
import { FormationModule } from './modules/formation/formation.module';
import { ContactModule } from './modules/contact/contact.module';
import { TontineModule } from './modules/tontine/tontine.module';
import { FichiersModule } from './modules/fichiers/fichiers.module';
import { EspaceMembreModule } from './modules/espace-membre/espace-membre.module';
import { EspaceAdminModule } from './modules/espace-admin/espace-admin.module';
import { DemandesMembresModule } from './modules/demandes-membres/demandes-membres.module';
import { ParametresPlateformeModule } from './modules/parametres-plateforme/parametres-plateforme.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('baseDeDonnees.url'),
        autoLoadEntities: true, // chaque module enregistre ses entités via forFeature()
        // Pas encore de système de migrations : acceptable tant que le schéma est simple,
        // à remplacer par des migrations TypeORM explicites (voir DB_SYNCHRONIZE).
        synchronize: config.get<boolean>('baseDeDonnees.synchroniser'),
      }),
    }),
    SanteModule,
    IdentiteAccesModule,
    PaiementsModule,
    AdhesionModule,
    ReseauMlmModule,
    GamificationModule,
    ProgrammesModule,
    CommunauteDiasporaModule,
    GouvernanceModule,
    FormationModule,
    ContactModule,
    TontineModule,
    FichiersModule,
    EspaceMembreModule,
    EspaceAdminModule,
    DemandesMembresModule,
    ParametresPlateformeModule,
    MarketplaceModule,
  ],
})
export class AppModule {}
