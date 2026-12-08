// Import Dependencies
import { useEffect, useSyncExternalStore } from "react";
import {
  AcademicCapIcon,
  ArchiveBoxIcon,
  BoltIcon,
  CakeIcon,
  CalendarDaysIcon,
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
  GiftIcon,
  HeartIcon,
  HomeModernIcon,
  PaintBrushIcon,
  ScissorsIcon,
  ShoppingBagIcon,
  SparklesIcon,
  SunIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { getCatalogue } from "api/marketplace";

// ----------------------------------------------------------------------

// Les données de la Marketplace viennent du serveur (GET /marketplace/catalogue,
// voir api/marketplace.js) : les boutiques ouvertes par les membres dans « Ma
// boutique », leurs articles et les avis laissés par les autres membres.
//
// PHOTOS. Chaque vendeur téléverse sa couverture, son logo et la photo de ses
// articles (POST /fichiers). Si une photo manque, on essaie la photo de la
// catégorie (public/marketplace/categories/<clé>.jpg, voir son LISEZMOI), puis
// on affiche un visuel de couleur avec l'icône de la catégorie (CoverArt.jsx).
//
// Les libellés des catégories sont traduits ("marketplace.categories.<clé>").
// Les classes Tailwind sont écrites en entier (pas de construction dynamique)
// pour que le build les retrouve. Les clés sont les mêmes que côté serveur
// (backend/src/modules/marketplace/domaine/marketplace.ts).
export const categories = [
  { key: "mode", Icon: SparklesIcon, tone: "from-pink-400 to-rose-500" },
  { key: "alimentation", Icon: CakeIcon, tone: "from-amber-400 to-orange-500" },
  { key: "maison", Icon: HomeModernIcon, tone: "from-teal-400 to-emerald-600" },
  { key: "electronique", Icon: DevicePhoneMobileIcon, tone: "from-sky-400 to-blue-600" },
  { key: "agriculture", Icon: SunIcon, tone: "from-lime-400 to-green-600" },
  { key: "sante", Icon: HeartIcon, tone: "from-red-400 to-rose-600" },
  { key: "artisanat", Icon: PaintBrushIcon, tone: "from-yellow-500 to-amber-700" },
  { key: "services", Icon: WrenchScrewdriverIcon, tone: "from-indigo-400 to-violet-600" },
  { key: "formations", Icon: AcademicCapIcon, tone: "from-purple-400 to-fuchsia-600" },
  { key: "gros", Icon: ArchiveBoxIcon, tone: "from-slate-500 to-gray-700" },
  { key: "chaussures", Icon: ShoppingBagIcon, tone: "from-orange-400 to-red-500" },
  { key: "couture", Icon: ScissorsIcon, tone: "from-fuchsia-400 to-pink-600" },
  { key: "auto", Icon: BoltIcon, tone: "from-zinc-500 to-slate-800" },
  { key: "cadeaux", Icon: GiftIcon, tone: "from-cyan-400 to-sky-600" },
  { key: "digital", Icon: ComputerDesktopIcon, tone: "from-blue-500 to-indigo-700" },
  { key: "evenementiel", Icon: CalendarDaysIcon, tone: "from-rose-400 to-purple-600" },
];

export const categoryOf = (key) => categories.find((category) => category.key === key) ?? categories[0];

// ----------------------------------------------------------------------
// Le catalogue chargé depuis le serveur, partagé par toutes les pages du mode
// Marketplace. "status" : "idle" (pas encore demandé), "loading", "ready" ou
// "error". Il est rechargé après chaque changement (avis laissé, boutique ou
// article modifié dans « Ma boutique »).

let state = { status: "idle", error: null, boutiques: [], products: [], reviews: [] };
const listeners = new Set();
let pending = null;

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function reloadCatalogue() {
  if (pending) return pending;
  if (state.status !== "ready") setState({ status: "loading", error: null });
  pending = getCatalogue()
    .then((data) =>
      setState({
        status: "ready",
        error: null,
        boutiques: data.boutiques ?? [],
        products: data.products ?? [],
        reviews: data.reviews ?? [],
      }),
    )
    .catch((error) => setState({ status: state.status === "ready" ? "ready" : "error", error }))
    .finally(() => {
      pending = null;
    });
  return pending;
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// À appeler en haut de chaque page qui lit le catalogue : la page se redessine
// quand les données arrivent (ou changent).
export function useMarketplaceCatalog() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (state.status === "idle") reloadCatalogue();
  }, []);
  return snapshot;
}

// ----------------------------------------------------------------------
// Lectures dans le catalogue chargé.

export const boutiqueOf = (slug) => state.boutiques.find((boutique) => boutique.slug === slug) ?? null;
export const productsOf = (slug) => state.products.filter((product) => product.shop === slug);
export const reviewsOf = (slug) => state.reviews.filter((review) => review.shop === slug);

export function ratingOf(slug) {
  const list = reviewsOf(slug);
  if (list.length === 0) return { average: 0, count: 0 };
  const sum = list.reduce((total, review) => total + review.rating, 0);
  return { average: sum / list.length, count: list.length };
}

// Minuscules, sans accents : "Épices" et "epices" se trouvent mutuellement.
export const normalize = (value = "") =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Prix à payer : le prix remise déduite (arrondi au franc).
export const finalPrice = (product) =>
  product.promo > 0 ? Math.round(product.price * (1 - product.promo / 100)) : product.price;

// État du stock : "unlimited" (service, formation), "out", "low" (5 ou moins), "in".
export function stockState(product) {
  if (product.stock === null || product.stock === undefined) return "unlimited";
  if (product.stock <= 0) return "out";
  if (product.stock <= 5) return "low";
  return "in";
}

// Photos (voir l'en-tête de ce fichier) : les adresses à essayer, dans l'ordre.
const categoryPhoto = (key) => `/marketplace/categories/${key}.jpg`;
export const productPhotos = (product) => [product.photoUrl, categoryPhoto(product.category)].filter(Boolean);
export const boutiqueCover = (boutique) => [boutique.coverUrl, categoryPhoto(boutique.categories?.[0])].filter(Boolean);
// null = pas de logo : on affiche les initiales.
export const boutiqueLogo = (boutique) => boutique.logoUrl || null;

// Visuel de la boutique : celui de sa première catégorie.
export const toneOfBoutique = (boutique) => categoryOf(boutique.categories?.[0]).tone;

// Correspondance d'une recherche avec un article / une boutique.
export function productMatches(product, query) {
  const q = normalize(query);
  if (!q) return true;
  const shop = boutiqueOf(product.shop);
  return [product.name, product.text, shop?.name, shop?.city].some((field) => normalize(field).includes(q));
}

export function boutiqueMatches(boutique, query) {
  const q = normalize(query);
  if (!q) return true;
  return [boutique.name, boutique.description, boutique.city, boutique.country, boutique.owner].some((field) =>
    normalize(field).includes(q),
  );
}

// Lien WhatsApp vers le vendeur, avec un message déjà écrit (null s'il n'a pas de numéro).
export function whatsappLink(phone, text) {
  const digits = String(phone ?? "").replace(/[^0-9]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text ?? "")}`;
}
