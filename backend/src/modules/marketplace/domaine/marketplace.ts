import { ResultatOperation } from '../../../commun/domaine/resultat-operation';

/**
 * DBC Marketplace (cahier des charges, sprint 2) : chaque membre peut ouvrir
 * UNE boutique pour présenter ses produits et services aux autres membres,
 * qui la notent (avis) et contactent le vendeur (message interne ou WhatsApp).
 * Pas de paiement en ligne : la vente se conclut entre membres.
 *
 * Ce fichier ne contient que des règles pures (aucune dépendance Nest ni base),
 * testées dans marketplace.spec.ts.
 */

/** Les catégories, mêmes clés que le frontend (Marketplace/marketplaceData.js). */
export const CATEGORIES_MARKETPLACE = [
  'mode',
  'alimentation',
  'maison',
  'electronique',
  'agriculture',
  'sante',
  'artisanat',
  'services',
  'formations',
  'gros',
  'chaussures',
  'couture',
  'auto',
  'cadeaux',
  'digital',
  'evenementiel',
] as const;
export type CategorieMarketplace = (typeof CATEGORIES_MARKETPLACE)[number];

export const estCategorie = (valeur: string): valeur is CategorieMarketplace =>
  (CATEGORIES_MARKETPLACE as readonly string[]).includes(valeur);

export interface Boutique {
  id: string;
  slug: string;
  proprietaireId: string;
  nom: string;
  description: string;
  ville: string;
  pays: string;
  categories: CategorieMarketplace[];
  whatsapp: string | null;
  logoUrl: string | null;
  couvertureUrl: string | null;
  /** Badge "Vérifiée", donné par l'administration. */
  verifiee: boolean;
  /** Une boutique désactivée par l'administration n'apparaît plus dans le catalogue. */
  active: boolean;
  creeLe: Date;
}

export interface Article {
  id: string;
  boutiqueId: string;
  categorie: CategorieMarketplace;
  nom: string;
  description: string;
  /** Prix en FCFA, avant remise. */
  prix: number;
  /** Remise en %, 0 = pas de promotion. */
  remise: number;
  /** Unités disponibles ; null = sans stock (service, formation). */
  stock: number | null;
  photoUrl: string | null;
  /** Le vendeur peut retirer un article sans le supprimer. */
  visible: boolean;
  creeLe: Date;
}

export interface Avis {
  id: string;
  boutiqueId: string;
  auteurId: string;
  auteurNom: string;
  note: number;
  commentaire: string;
  creeLe: Date;
}

export interface MessageVendeur {
  id: string;
  boutiqueId: string;
  expediteurId: string;
  expediteurNom: string;
  expediteurTelephone: string | null;
  articleId: string | null;
  articleNom: string | null;
  message: string;
  creeLe: Date;
}

// ----------------------------------------------------------------------

/** "Beauté Nadia & Co" -> "beaute-nadia-co" (adresse de la boutique). */
export function slugifier(nom: string): string {
  const slug = nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug || 'boutique';
}

const texte = (valeur: string | null | undefined) => (valeur ?? '').trim();
const optionnel = (valeur: string | null | undefined) => texte(valeur) || null;

export interface SaisieBoutique {
  nom: string;
  description: string;
  ville: string;
  pays: string;
  categories: string[];
  whatsapp?: string | null;
  logoUrl?: string | null;
  couvertureUrl?: string | null;
}

export type BoutiqueValidee = Omit<Boutique, 'id' | 'slug' | 'proprietaireId' | 'verifiee' | 'active' | 'creeLe'>;

export function validerBoutique(saisie: SaisieBoutique): ResultatOperation<BoutiqueValidee> {
  const nom = texte(saisie.nom);
  if (nom.length < 2 || nom.length > 80) return ResultatOperation.echec('Le nom de la boutique doit faire entre 2 et 80 caractères.');
  const description = texte(saisie.description);
  if (description.length < 10) return ResultatOperation.echec('Présentez votre boutique en quelques mots (10 caractères au moins).');
  const ville = texte(saisie.ville);
  const pays = texte(saisie.pays);
  if (!ville || !pays) return ResultatOperation.echec('La ville et le pays de la boutique sont obligatoires.');
  const categories = [...new Set(saisie.categories ?? [])];
  if (categories.length === 0) return ResultatOperation.echec('Choisissez au moins une catégorie.');
  if (categories.length > 3) return ResultatOperation.echec('Trois catégories au maximum par boutique.');
  const inconnue = categories.find((categorie) => !estCategorie(categorie));
  if (inconnue) return ResultatOperation.echec(`Catégorie inconnue : ${inconnue}.`);
  const whatsapp = optionnel(saisie.whatsapp)?.replace(/[\s.-]/g, '') ?? null;
  if (whatsapp && !/^\+?[0-9]{8,15}$/.test(whatsapp)) return ResultatOperation.echec('Numéro WhatsApp invalide.');

  return ResultatOperation.ok({
    nom,
    description,
    ville,
    pays,
    categories: categories as CategorieMarketplace[],
    whatsapp,
    logoUrl: optionnel(saisie.logoUrl),
    couvertureUrl: optionnel(saisie.couvertureUrl),
  });
}

export interface SaisieArticle {
  nom: string;
  description?: string | null;
  categorie: string;
  prix: number;
  remise?: number | null;
  stock?: number | null;
  photoUrl?: string | null;
  visible?: boolean;
}

export type ArticleValide = Omit<Article, 'id' | 'boutiqueId' | 'creeLe'>;

export function validerArticle(saisie: SaisieArticle): ResultatOperation<ArticleValide> {
  const nom = texte(saisie.nom);
  if (nom.length < 2 || nom.length > 120) return ResultatOperation.echec("Le nom de l'article doit faire entre 2 et 120 caractères.");
  if (!estCategorie(saisie.categorie)) return ResultatOperation.echec(`Catégorie inconnue : ${saisie.categorie}.`);
  if (!Number.isInteger(saisie.prix) || saisie.prix < 0) return ResultatOperation.echec('Le prix doit être un nombre entier positif (FCFA).');
  const remise = saisie.remise ?? 0;
  if (!Number.isInteger(remise) || remise < 0 || remise > 90) return ResultatOperation.echec('La remise doit être comprise entre 0 et 90 %.');
  const stock = saisie.stock ?? null;
  if (stock !== null && (!Number.isInteger(stock) || stock < 0)) return ResultatOperation.echec('Le stock doit être un nombre entier positif.');

  return ResultatOperation.ok({
    nom,
    description: texte(saisie.description),
    categorie: saisie.categorie,
    prix: saisie.prix,
    remise,
    stock,
    photoUrl: optionnel(saisie.photoUrl),
    visible: saisie.visible ?? true,
  });
}

export function validerAvis(note: number, commentaire: string): ResultatOperation<{ note: number; commentaire: string }> {
  if (!Number.isInteger(note) || note < 1 || note > 5) return ResultatOperation.echec('La note doit être comprise entre 1 et 5.');
  const texteAvis = texte(commentaire);
  if (texteAvis.length < 3) return ResultatOperation.echec('Ajoutez un commentaire de quelques mots.');
  if (texteAvis.length > 1000) return ResultatOperation.echec('Commentaire trop long (1000 caractères au maximum).');
  return ResultatOperation.ok({ note, commentaire: texteAvis });
}
