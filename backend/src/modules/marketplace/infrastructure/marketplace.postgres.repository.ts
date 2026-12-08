import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Article, Avis, Boutique, CategorieMarketplace, MessageVendeur } from '../domaine/marketplace';
import { MarketplaceRepositoryPort } from '../domaine/marketplace.repository.port';
import { ArticleOrmEntity, AvisOrmEntity, BoutiqueOrmEntity, MessageVendeurOrmEntity } from './marketplace.orm-entities';

const versBoutique = (ligne: BoutiqueOrmEntity): Boutique => ({
  ...ligne,
  categories: (ligne.categories ?? []) as CategorieMarketplace[],
});

const versArticle = (ligne: ArticleOrmEntity): Article => ({
  ...ligne,
  categorie: ligne.categorie as CategorieMarketplace,
});

@Injectable()
export class MarketplacePostgresRepository implements MarketplaceRepositoryPort {
  constructor(
    @InjectRepository(BoutiqueOrmEntity) private readonly boutiques: Repository<BoutiqueOrmEntity>,
    @InjectRepository(ArticleOrmEntity) private readonly articles: Repository<ArticleOrmEntity>,
    @InjectRepository(AvisOrmEntity) private readonly avis: Repository<AvisOrmEntity>,
    @InjectRepository(MessageVendeurOrmEntity) private readonly messages: Repository<MessageVendeurOrmEntity>,
  ) {}

  async listerBoutiques({ activesSeulement }: { activesSeulement: boolean }): Promise<Boutique[]> {
    const lignes = await this.boutiques.find({
      where: activesSeulement ? { active: true } : {},
      order: { creeLe: 'DESC' },
    });
    return lignes.map(versBoutique);
  }

  async trouverBoutiqueParSlug(slug: string): Promise<Boutique | null> {
    const ligne = await this.boutiques.findOne({ where: { slug } });
    return ligne ? versBoutique(ligne) : null;
  }

  async trouverBoutiqueDuProprietaire(proprietaireId: string): Promise<Boutique | null> {
    const ligne = await this.boutiques.findOne({ where: { proprietaireId } });
    return ligne ? versBoutique(ligne) : null;
  }

  async slugExiste(slug: string): Promise<boolean> {
    return (await this.boutiques.count({ where: { slug } })) > 0;
  }

  async sauvegarderBoutique(boutique: Omit<Boutique, 'id' | 'creeLe'> & { id?: string }): Promise<Boutique> {
    const ligne = await this.boutiques.save(this.boutiques.create(boutique));
    return versBoutique(ligne);
  }

  async listerArticles({ boutiqueId, visiblesSeulement }: { boutiqueId?: string; visiblesSeulement: boolean }): Promise<Article[]> {
    const lignes = await this.articles.find({
      where: { ...(boutiqueId ? { boutiqueId } : {}), ...(visiblesSeulement ? { visible: true } : {}) },
      order: { creeLe: 'DESC' },
    });
    return lignes.map(versArticle);
  }

  async trouverArticle(id: string): Promise<Article | null> {
    const ligne = await this.articles.findOne({ where: { id } });
    return ligne ? versArticle(ligne) : null;
  }

  async sauvegarderArticle(article: Omit<Article, 'id' | 'creeLe'> & { id?: string }): Promise<Article> {
    const ligne = await this.articles.save(this.articles.create(article));
    return versArticle(ligne);
  }

  async supprimerArticle(id: string): Promise<void> {
    await this.articles.delete({ id });
  }

  async listerAvis({ boutiqueIds }: { boutiqueIds?: string[] }): Promise<Avis[]> {
    if (boutiqueIds && boutiqueIds.length === 0) return [];
    return this.avis.find({
      where: boutiqueIds ? { boutiqueId: In(boutiqueIds) } : {},
      order: { creeLe: 'DESC' },
    });
  }

  async enregistrerAvis(avis: Omit<Avis, 'id' | 'creeLe'>): Promise<Avis> {
    const existant = await this.avis.findOne({ where: { boutiqueId: avis.boutiqueId, auteurId: avis.auteurId } });
    if (existant) {
      // Le membre change d'avis : on remplace l'ancien (et sa date).
      await this.avis.delete({ id: existant.id });
    }
    return this.avis.save(this.avis.create(avis));
  }

  async enregistrerMessage(message: Omit<MessageVendeur, 'id' | 'creeLe'>): Promise<MessageVendeur> {
    return this.messages.save(this.messages.create(message));
  }

  async listerMessages(boutiqueId: string): Promise<MessageVendeur[]> {
    return this.messages.find({ where: { boutiqueId }, order: { creeLe: 'DESC' }, take: 200 });
  }
}
