import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdhesionModule } from '../adhesion/adhesion.module';
import { MarketplaceService } from './application/marketplace.service';
import { MarketplaceRepositoryPort } from './domaine/marketplace.repository.port';
import { ENTITES_MARKETPLACE } from './infrastructure/marketplace.orm-entities';
import { MarketplacePostgresRepository } from './infrastructure/marketplace.postgres.repository';
import { MarketplaceController } from './interface/marketplace.controller';

/**
 * DBC Marketplace (pilier « Réseauter » du cahier des charges) : boutiques des
 * membres, articles, avis et messages au vendeur. Dépend d'Adhésion pour le
 * nom des membres (propriétaires, auteurs des avis).
 */
@Module({
  imports: [TypeOrmModule.forFeature(ENTITES_MARKETPLACE), AdhesionModule],
  controllers: [MarketplaceController],
  providers: [MarketplaceService, { provide: MarketplaceRepositoryPort, useClass: MarketplacePostgresRepository }],
})
export class MarketplaceModule {}
