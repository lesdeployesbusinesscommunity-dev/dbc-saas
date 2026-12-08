import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../identite-acces/interface/jwt-auth.guard';
import { UtilisateurCourant } from '../../identite-acces/interface/utilisateur-courant.decorator';
import { Utilisateur } from '../../identite-acces/domaine/utilisateur';
import { AdminSecretGuard } from '../../../commun/gardes/admin-secret.guard';
import { Article, Avis, MessageVendeur, SaisieArticle } from '../domaine/marketplace';
import { BoutiqueAffichee, MarketplaceService } from '../application/marketplace.service';
import {
  ArticleDto,
  ContacterVendeurDto,
  EnregistrerBoutiqueDto,
  LaisserAvisDto,
  ModererBoutiqueDto,
  ModifierArticleDto,
} from './dto/marketplace.dto';

// Formes de réponse (API en anglais, voir les conventions du projet).
function versReponseBoutique(boutique: BoutiqueAffichee) {
  return {
    slug: boutique.slug,
    name: boutique.nom,
    owner: boutique.proprietaireNom,
    ownerId: boutique.proprietaireId,
    city: boutique.ville,
    country: boutique.pays,
    since: boutique.creeLe.getFullYear(),
    verified: boutique.verifiee,
    active: boutique.active,
    categories: boutique.categories,
    description: boutique.description,
    whatsapp: boutique.whatsapp,
    logoUrl: boutique.logoUrl,
    coverUrl: boutique.couvertureUrl,
  };
}

function versReponseArticle(article: Article, slugParBoutique: Map<string, string>) {
  return {
    id: article.id,
    shop: slugParBoutique.get(article.boutiqueId) ?? null,
    category: article.categorie,
    name: article.nom,
    text: article.description,
    price: article.prix,
    promo: article.remise,
    stock: article.stock,
    photoUrl: article.photoUrl,
    visible: article.visible,
  };
}

function versReponseAvis(avis: Avis, slugParBoutique: Map<string, string>) {
  return {
    id: avis.id,
    shop: slugParBoutique.get(avis.boutiqueId) ?? null,
    authorId: avis.auteurId,
    author: avis.auteurNom,
    rating: avis.note,
    date: avis.creeLe.toISOString().slice(0, 10),
    text: avis.commentaire,
  };
}

function versReponseMessage(message: MessageVendeur) {
  return {
    id: message.id,
    from: message.expediteurNom,
    fromPhone: message.expediteurTelephone,
    productId: message.articleId,
    productName: message.articleNom,
    message: message.message,
    sentAt: message.creeLe.toISOString(),
  };
}

const slugs = (boutiques: Array<{ id: string; slug: string }>) => new Map(boutiques.map((b) => [b.id, b.slug]));

const versSaisieArticle = (dto: Partial<ArticleDto>) => ({
  nom: dto.name,
  description: dto.text,
  categorie: dto.category,
  prix: dto.price,
  remise: dto.promo,
  stock: dto.stock,
  photoUrl: dto.photoUrl,
  visible: dto.visible,
});

/**
 * DBC Marketplace — réservée aux membres connectés (le catalogue n'est pas
 * public). « Ma boutique » : chaque membre gère SA boutique (une seule).
 */
@ApiTags('marketplace')
@Controller('marketplace')
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  // ---------------------------------------------------------------- acheteur

  @Get('catalogue')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Catalogue : boutiques actives, articles visibles et avis' })
  async catalogue() {
    const { boutiques, articles, avis } = await this.marketplace.catalogue();
    const parId = slugs(boutiques);
    return {
      boutiques: boutiques.map(versReponseBoutique),
      products: articles.map((article) => versReponseArticle(article, parId)),
      reviews: avis.map((item) => versReponseAvis(item, parId)),
    };
  }

  @Post('boutiques/:slug/avis')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Noter une boutique (un avis par membre : le nouveau remplace l'ancien)" })
  async laisserAvis(@Param('slug') slug: string, @Body() dto: LaisserAvisDto, @UtilisateurCourant() utilisateur: Utilisateur) {
    const avis = await this.marketplace.laisserAvis(slug, utilisateur.id!, { note: dto.rating, commentaire: dto.text });
    return versReponseAvis(avis, new Map([[avis.boutiqueId, slug]]));
  }

  @Post('boutiques/:slug/messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Envoyer un message au vendeur (il le lit dans « Ma boutique »)' })
  async contacter(@Param('slug') slug: string, @Body() dto: ContacterVendeurDto, @UtilisateurCourant() utilisateur: Utilisateur) {
    const message = await this.marketplace.contacterVendeur(
      slug,
      { id: utilisateur.id!, telephone: utilisateur.telephone ?? null },
      { message: dto.message, articleId: dto.productId ?? null },
    );
    return { id: message.id };
  }

  // ----------------------------------------------------------------- vendeur

  @Get('ma-boutique')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ma boutique : présentation, tous mes articles (même retirés) et messages reçus' })
  async maBoutique(@UtilisateurCourant() utilisateur: Utilisateur) {
    const { boutique, articles, messages } = await this.marketplace.espaceVendeur(utilisateur.id!);
    const parId = boutique ? slugs([boutique]) : new Map<string, string>();
    return {
      boutique: boutique ? versReponseBoutique(boutique) : null,
      products: articles.map((article) => versReponseArticle(article, parId)),
      messages: messages.map(versReponseMessage),
      defaultWhatsapp: utilisateur.telephone ?? null,
    };
  }

  @Put('ma-boutique')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ouvrir ma boutique, ou modifier sa présentation' })
  async enregistrerBoutique(@Body() dto: EnregistrerBoutiqueDto, @UtilisateurCourant() utilisateur: Utilisateur) {
    const boutique = await this.marketplace.enregistrerBoutique(
      utilisateur.id!,
      {
        nom: dto.name,
        description: dto.description,
        ville: dto.city,
        pays: dto.country,
        categories: dto.categories,
        whatsapp: dto.whatsapp?.trim() || null,
        logoUrl: dto.logoUrl,
        couvertureUrl: dto.coverUrl,
      },
      utilisateur.telephone ?? null,
    );
    return versReponseBoutique(boutique);
  }

  @Post('ma-boutique/articles')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ajouter un article à ma boutique' })
  async ajouterArticle(@Body() dto: ArticleDto, @UtilisateurCourant() utilisateur: Utilisateur) {
    const article = await this.marketplace.ajouterArticle(utilisateur.id!, versSaisieArticle(dto) as SaisieArticle);
    return versReponseArticle(article, new Map());
  }

  @Patch('ma-boutique/articles/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Modifier un article de ma boutique (prix, stock, promotion, photo, visibilité...)" })
  async modifierArticle(@Param('id') id: string, @Body() dto: ModifierArticleDto, @UtilisateurCourant() utilisateur: Utilisateur) {
    const article = await this.marketplace.modifierArticle(utilisateur.id!, id, versSaisieArticle(dto) as Partial<SaisieArticle>);
    return versReponseArticle(article, new Map());
  }

  @Delete('ma-boutique/articles/:id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Supprimer un article de ma boutique' })
  async supprimerArticle(@Param('id') id: string, @UtilisateurCourant() utilisateur: Utilisateur) {
    await this.marketplace.supprimerArticle(utilisateur.id!, id);
    return { id };
  }

  // ------------------------------------------------------------ administration

  @Get('admin/boutiques')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toutes les boutiques, même désactivées (admin)' })
  async listerPourAdmin() {
    const boutiques = await this.marketplace.listerPourAdmin();
    return boutiques.map((boutique) => ({ ...versReponseBoutique(boutique), productCount: boutique.nombreArticles }));
  }

  @Patch('admin/boutiques/:slug')
  @UseGuards(AdminSecretGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vérifier une boutique ou la retirer du catalogue (admin)' })
  async moderer(@Param('slug') slug: string, @Body() dto: ModererBoutiqueDto) {
    const boutique = await this.marketplace.moderer(slug, { verifiee: dto.verified, active: dto.active });
    return versReponseBoutique(boutique);
  }
}
