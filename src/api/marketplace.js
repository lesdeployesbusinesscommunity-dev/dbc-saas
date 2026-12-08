// Local Imports
import { httpClient } from "./httpClient";

// ----------------------------------------------------------------------
// DBC Marketplace (backend : modules/marketplace). Réservée aux membres
// connectés : le jeton de session est ajouté par httpClient.

// GET /marketplace/catalogue — { boutiques, products, reviews } : les boutiques
// actives, leurs articles visibles et les avis.
export async function getCatalogue() {
  const { data } = await httpClient.get("/marketplace/catalogue");
  return data;
}

// POST /marketplace/boutiques/:slug/avis — { rating (1-5), text }. Un avis par
// membre et par boutique : le nouveau remplace l'ancien.
export async function laisserAvis(slug, { rating, text }) {
  const { data } = await httpClient.post(`/marketplace/boutiques/${encodeURIComponent(slug)}/avis`, { rating, text });
  return data;
}

// POST /marketplace/boutiques/:slug/messages — message au vendeur, avec
// l'article concerné s'il y en a un. Le vendeur le lit dans « Ma boutique ».
export async function contacterVendeur(slug, { message, productId }) {
  const { data } = await httpClient.post(`/marketplace/boutiques/${encodeURIComponent(slug)}/messages`, {
    message,
    ...(productId ? { productId } : {}),
  });
  return data;
}

// GET /marketplace/ma-boutique — { boutique (ou null), products, messages, defaultWhatsapp }.
export async function getMaBoutique() {
  const { data } = await httpClient.get("/marketplace/ma-boutique");
  return data;
}

// PUT /marketplace/ma-boutique — ouvre la boutique ou modifie sa présentation.
export async function enregistrerMaBoutique({ name, description, city, country, categories, whatsapp, logoUrl, coverUrl }) {
  const { data } = await httpClient.put("/marketplace/ma-boutique", {
    name,
    description,
    city,
    country,
    categories,
    whatsapp: whatsapp || undefined,
    logoUrl: logoUrl ?? null,
    coverUrl: coverUrl ?? null,
  });
  return data;
}

// Seuls les champs fournis sont envoyés : une modification partielle (ex.
// { visible: false }) ne touche ni la photo ni le stock. "stock: null" = sans
// stock (service, formation) ; "photoUrl: null" = retirer la photo.
const ARTICLE_FIELDS = ["name", "text", "category", "price", "promo", "stock", "photoUrl", "visible"];
const articleBody = (article) =>
  Object.fromEntries(ARTICLE_FIELDS.filter((field) => article[field] !== undefined).map((field) => [field, article[field]]));

export async function ajouterArticle(article) {
  const { data } = await httpClient.post("/marketplace/ma-boutique/articles", articleBody(article));
  return data;
}

export async function modifierArticle(id, article) {
  const { data } = await httpClient.patch(`/marketplace/ma-boutique/articles/${id}`, articleBody(article));
  return data;
}

export async function supprimerArticle(id) {
  const { data } = await httpClient.delete(`/marketplace/ma-boutique/articles/${id}`);
  return data;
}
