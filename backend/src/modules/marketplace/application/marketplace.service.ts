import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import {
  Article,
  Avis,
  Boutique,
  MessageVendeur,
  SaisieArticle,
  SaisieBoutique,
  slugifier,
  validerArticle,
  validerAvis,
  validerBoutique,
} from '../domaine/marketplace';
import { MarketplaceRepositoryPort } from '../domaine/marketplace.repository.port';

/** Une boutique accompagnée du nom de son propriétaire (pour l'affichage). */
export interface BoutiqueAffichee extends Boutique {
  proprietaireNom: string;
}

export interface Catalogue {
  boutiques: BoutiqueAffichee[];
  articles: Article[];
  avis: Avis[];
}

export interface EspaceVendeur {
  boutique: BoutiqueAffichee | null;
  articles: Article[];
  messages: MessageVendeur[];
}

function verifier<T>(resultat: { succes: boolean; valeur?: T; erreur?: string }): T {
  if (!resultat.succes) throw new BadRequestException(resultat.erreur);
  return resultat.valeur as T;
}

/**
 * Les cas d'usage de la Marketplace : le catalogue (côté acheteur), « Ma
 * boutique » (côté vendeur), les avis et les messages au vendeur, et la
 * modération par l'administration.
 */
@Injectable()
export class MarketplaceService {
  constructor(
    private readonly depot: MarketplaceRepositoryPort,
    private readonly membres: MembreRepositoryPort,
  ) {}

  // ---------------------------------------------------------------- acheteur

  /** Tout le catalogue visible : boutiques actives, articles visibles, avis. */
  async catalogue(): Promise<Catalogue> {
    const boutiques = await this.depot.listerBoutiques({ activesSeulement: true });
    const ids = new Set(boutiques.map((boutique) => boutique.id));
    const [articles, avis, affichees] = await Promise.all([
      this.depot.listerArticles({ visiblesSeulement: true }),
      this.depot.listerAvis({ boutiqueIds: [...ids] }),
      this.avecProprietaires(boutiques),
    ]);
    return { boutiques: affichees, articles: articles.filter((article) => ids.has(article.boutiqueId)), avis };
  }

  async laisserAvis(slug: string, auteurId: string, saisie: { note: number; commentaire: string }): Promise<Avis> {
    const boutique = await this.boutiqueActive(slug);
    if (boutique.proprietaireId === auteurId) throw new ForbiddenException('Vous ne pouvez pas noter votre propre boutique.');
    const { note, commentaire } = verifier(validerAvis(saisie.note, saisie.commentaire));
    const auteur = await this.membres.trouverParId(auteurId);
    return this.depot.enregistrerAvis({
      boutiqueId: boutique.id,
      auteurId,
      auteurNom: this.nomCourt(auteur?.nomComplet),
      note,
      commentaire,
    });
  }

  async contacterVendeur(
    slug: string,
    expediteur: { id: string; telephone: string | null },
    saisie: { message: string; articleId?: string | null },
  ): Promise<MessageVendeur> {
    const boutique = await this.boutiqueActive(slug);
    if (boutique.proprietaireId === expediteur.id) throw new BadRequestException("C'est votre propre boutique.");
    const message = (saisie.message ?? '').trim();
    if (message.length < 2) throw new BadRequestException('Le message est vide.');
    if (message.length > 2000) throw new BadRequestException('Message trop long (2000 caractères au maximum).');

    let article: Article | null = null;
    if (saisie.articleId) {
      article = await this.depot.trouverArticle(saisie.articleId);
      if (!article || article.boutiqueId !== boutique.id) throw new NotFoundException("Cet article n'existe pas dans cette boutique.");
    }
    const membre = await this.membres.trouverParId(expediteur.id);
    return this.depot.enregistrerMessage({
      boutiqueId: boutique.id,
      expediteurId: expediteur.id,
      expediteurNom: membre?.nomComplet || 'Membre DBC',
      expediteurTelephone: expediteur.telephone,
      articleId: article?.id ?? null,
      articleNom: article?.nom ?? null,
      message,
    });
  }

  // ----------------------------------------------------------------- vendeur

  async espaceVendeur(proprietaireId: string): Promise<EspaceVendeur> {
    const boutique = await this.depot.trouverBoutiqueDuProprietaire(proprietaireId);
    if (!boutique) return { boutique: null, articles: [], messages: [] };
    const [articles, messages, [affichee]] = await Promise.all([
      this.depot.listerArticles({ boutiqueId: boutique.id, visiblesSeulement: false }),
      this.depot.listerMessages(boutique.id),
      this.avecProprietaires([boutique]),
    ]);
    return { boutique: affichee, articles, messages };
  }

  /** Ouvre la boutique du membre, ou met à jour sa présentation. L'adresse (slug) ne change plus après l'ouverture. */
  async enregistrerBoutique(proprietaireId: string, saisie: SaisieBoutique, telephoneParDefaut: string | null): Promise<BoutiqueAffichee> {
    const valeurs = verifier(validerBoutique({ ...saisie, whatsapp: saisie.whatsapp ?? telephoneParDefaut }));
    const existante = await this.depot.trouverBoutiqueDuProprietaire(proprietaireId);
    const boutique = existante
      ? await this.depot.sauvegarderBoutique({ ...existante, ...valeurs })
      : await this.depot.sauvegarderBoutique({
          ...valeurs,
          slug: await this.slugLibre(valeurs.nom),
          proprietaireId,
          verifiee: false,
          active: true,
        });
    const [affichee] = await this.avecProprietaires([boutique]);
    return affichee;
  }

  async ajouterArticle(proprietaireId: string, saisie: SaisieArticle): Promise<Article> {
    const boutique = await this.boutiqueDuVendeur(proprietaireId);
    const valeurs = verifier(validerArticle(saisie));
    return this.depot.sauvegarderArticle({ ...valeurs, boutiqueId: boutique.id });
  }

  async modifierArticle(proprietaireId: string, articleId: string, saisie: Partial<SaisieArticle>): Promise<Article> {
    const article = await this.articleDuVendeur(proprietaireId, articleId);
    const valeurs = verifier(
      validerArticle({
        nom: saisie.nom ?? article.nom,
        description: saisie.description ?? article.description,
        categorie: saisie.categorie ?? article.categorie,
        prix: saisie.prix ?? article.prix,
        remise: saisie.remise ?? article.remise,
        stock: saisie.stock === undefined ? article.stock : saisie.stock,
        photoUrl: saisie.photoUrl === undefined ? article.photoUrl : saisie.photoUrl,
        visible: saisie.visible ?? article.visible,
      }),
    );
    return this.depot.sauvegarderArticle({ ...article, ...valeurs });
  }

  async supprimerArticle(proprietaireId: string, articleId: string): Promise<void> {
    const article = await this.articleDuVendeur(proprietaireId, articleId);
    await this.depot.supprimerArticle(article.id);
  }

  // ------------------------------------------------------------ administration

  async listerPourAdmin(): Promise<Array<BoutiqueAffichee & { nombreArticles: number }>> {
    const boutiques = await this.depot.listerBoutiques({ activesSeulement: false });
    const [affichees, articles] = await Promise.all([
      this.avecProprietaires(boutiques),
      this.depot.listerArticles({ visiblesSeulement: false }),
    ]);
    return affichees.map((boutique) => ({
      ...boutique,
      nombreArticles: articles.filter((article) => article.boutiqueId === boutique.id).length,
    }));
  }

  async moderer(slug: string, decision: { verifiee?: boolean; active?: boolean }): Promise<BoutiqueAffichee> {
    const boutique = await this.depot.trouverBoutiqueParSlug(slug);
    if (!boutique) throw new NotFoundException('Boutique introuvable.');
    const modifiee = await this.depot.sauvegarderBoutique({
      ...boutique,
      verifiee: decision.verifiee ?? boutique.verifiee,
      active: decision.active ?? boutique.active,
    });
    const [affichee] = await this.avecProprietaires([modifiee]);
    return affichee;
  }

  // ------------------------------------------------------------------ outils

  private async boutiqueActive(slug: string): Promise<Boutique> {
    const boutique = await this.depot.trouverBoutiqueParSlug(slug);
    if (!boutique || !boutique.active) throw new NotFoundException('Boutique introuvable.');
    return boutique;
  }

  private async boutiqueDuVendeur(proprietaireId: string): Promise<Boutique> {
    const boutique = await this.depot.trouverBoutiqueDuProprietaire(proprietaireId);
    if (!boutique) throw new BadRequestException("Ouvrez d'abord votre boutique.");
    return boutique;
  }

  private async articleDuVendeur(proprietaireId: string, articleId: string): Promise<Article> {
    const boutique = await this.boutiqueDuVendeur(proprietaireId);
    const article = await this.depot.trouverArticle(articleId);
    if (!article || article.boutiqueId !== boutique.id) throw new NotFoundException('Article introuvable dans votre boutique.');
    return article;
  }

  private async slugLibre(nom: string): Promise<string> {
    const base = slugifier(nom);
    let slug = base;
    for (let n = 2; await this.depot.slugExiste(slug); n += 1) slug = `${base}-${n}`;
    return slug;
  }

  private async avecProprietaires(boutiques: Boutique[]): Promise<BoutiqueAffichee[]> {
    const ids = [...new Set(boutiques.map((boutique) => boutique.proprietaireId))];
    const membres = await Promise.all(ids.map((id) => this.membres.trouverParId(id)));
    const noms = new Map(ids.map((id, index) => [id, membres[index]?.nomComplet || 'Membre DBC']));
    return boutiques.map((boutique) => ({ ...boutique, proprietaireNom: noms.get(boutique.proprietaireId)! }));
  }

  /** "Estelle Bekono" -> "Estelle B." : les avis sont signés discrètement. */
  private nomCourt(nom: string | undefined): string {
    const [prenom, ...reste] = (nom ?? '').trim().split(/\s+/).filter(Boolean);
    if (!prenom) return 'Membre DBC';
    return reste.length ? `${prenom} ${reste[0][0].toUpperCase()}.` : prenom;
  }
}
