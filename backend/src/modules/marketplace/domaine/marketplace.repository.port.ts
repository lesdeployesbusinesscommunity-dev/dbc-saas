import { Article, Avis, Boutique, MessageVendeur } from './marketplace';

export abstract class MarketplaceRepositoryPort {
  // Boutiques
  abstract listerBoutiques(options: { activesSeulement: boolean }): Promise<Boutique[]>;
  abstract trouverBoutiqueParSlug(slug: string): Promise<Boutique | null>;
  abstract trouverBoutiqueDuProprietaire(proprietaireId: string): Promise<Boutique | null>;
  abstract slugExiste(slug: string): Promise<boolean>;
  abstract sauvegarderBoutique(boutique: Omit<Boutique, 'id' | 'creeLe'> & { id?: string }): Promise<Boutique>;

  // Articles
  abstract listerArticles(options: { boutiqueId?: string; visiblesSeulement: boolean }): Promise<Article[]>;
  abstract trouverArticle(id: string): Promise<Article | null>;
  abstract sauvegarderArticle(article: Omit<Article, 'id' | 'creeLe'> & { id?: string }): Promise<Article>;
  abstract supprimerArticle(id: string): Promise<void>;

  // Avis : un seul par membre et par boutique (le dernier remplace le précédent).
  abstract listerAvis(options: { boutiqueIds?: string[] }): Promise<Avis[]>;
  abstract enregistrerAvis(avis: Omit<Avis, 'id' | 'creeLe'>): Promise<Avis>;

  // Messages adressés au vendeur
  abstract enregistrerMessage(message: Omit<MessageVendeur, 'id' | 'creeLe'>): Promise<MessageVendeur>;
  abstract listerMessages(boutiqueId: string): Promise<MessageVendeur[]>;
}
