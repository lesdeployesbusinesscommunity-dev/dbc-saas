// Import Dependencies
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

// ----------------------------------------------------------------------

// Données de démonstration de la Marketplace (boutiques, articles, avis), en
// attendant le backend : tout ce qu'un vendeur renseignera lui-même (nom de
// boutique, présentation, articles, prix, stock, photos) viendra de son
// dossier boutique ; les avis, des commandes réellement livrées. Les noms
// ci-dessous sont fictifs.
//
// PHOTOS. Elles sont dans le dossier public/marketplace/ (voir son LISEZMOI) :
//   - produits/<image>.jpg      la photo de chaque article ("image" ci-dessous) ;
//   - categories/<clé>.jpg      une photo par catégorie, utilisée si l'article
//                               n'a pas la sienne ;
//   - boutiques/<slug>.jpg      la couverture d'une boutique ;
//   - boutiques/<slug>-logo.jpg son logo (sinon : ses initiales).
// Une photo absente n'est jamais une erreur : on retombe sur la suivante, puis
// sur un visuel de couleur avec l'icône de la catégorie (voir CoverArt.jsx).
//
// Les libellés des catégories sont traduits ("marketplace.categories.<clé>").
// Les classes Tailwind sont écrites en entier (pas de construction dynamique)
// pour que le build les retrouve.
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

export const boutiques = [
  {
    slug: "beaute-nadia",
    name: "Beauté Nadia",
    owner: "Nadia Fouda",
    city: "Douala",
    country: "Cameroun",
    since: 2025,
    verified: true,
    categories: ["mode", "sante"],
    description:
      "Soins du visage et du corps, cosmétiques naturels et accessoires de beauté. Chaque produit est choisi pour les peaux africaines, avec des conseils personnalisés à chaque commande.",
  },
  {
    slug: "saveurs-du-terroir",
    name: "Saveurs du Terroir",
    owner: "Prosper Ekani",
    city: "Yaoundé",
    country: "Cameroun",
    since: 2024,
    verified: true,
    categories: ["alimentation"],
    description:
      "Épices, huiles, miels et produits transformés de nos terroirs, préparés en petites quantités et livrés frais dans toute la ville.",
  },
  {
    slug: "maison-elegance",
    name: "Maison Élégance",
    owner: "Sonia Ndong",
    city: "Libreville",
    country: "Gabon",
    since: 2025,
    verified: false,
    categories: ["maison"],
    description: "Décoration, linge de maison et petits équipements pour une maison soignée, à des prix accessibles.",
  },
  {
    slug: "techplus-dakar",
    name: "TechPlus Dakar",
    owner: "Mamadou Diallo",
    city: "Dakar",
    country: "Sénégal",
    since: 2024,
    verified: true,
    categories: ["electronique"],
    description:
      "Téléphones, accessoires et petit matériel informatique neufs, garantis, avec assistance à l'installation.",
  },
  {
    slug: "agrivert-cameroun",
    name: "AgriVert Cameroun",
    owner: "Éric Tchoumi",
    city: "Bafoussam",
    country: "Cameroun",
    since: 2023,
    verified: true,
    categories: ["agriculture", "gros"],
    description:
      "Producteur et grossiste de céréales, tubercules et intrants agricoles. Ventes au détail et en gros, avec devis sur demande pour les grosses quantités.",
  },
  {
    slug: "atelier-kente",
    name: "Atelier Kenté",
    owner: "Awa Koné",
    city: "Abidjan",
    country: "Côte d'Ivoire",
    since: 2025,
    verified: false,
    categories: ["artisanat", "mode"],
    description: "Tissus, sacs et bijoux faits main par des artisans, entre tradition et créations contemporaines.",
  },
  {
    slug: "coach-business-pro",
    name: "Coach Business Pro",
    owner: "Joël Mbarga",
    city: "Douala",
    country: "Cameroun",
    since: 2024,
    verified: true,
    categories: ["services", "formations"],
    description:
      "Accompagnement des entrepreneurs : plan d'affaires, gestion, vente. Séances individuelles et formations en groupe, en présentiel ou à distance.",
  },
  {
    slug: "bien-etre-naturel",
    name: "Bien-Être Naturel",
    owner: "Edem Agbeko",
    city: "Lomé",
    country: "Togo",
    since: 2025,
    verified: false,
    categories: ["sante"],
    description: "Tisanes, huiles essentielles et compléments d'origine naturelle pour le quotidien.",
  },
  {
    slug: "pieds-chics",
    name: "Pieds Chics",
    owner: "Brice Nkoulou",
    city: "Douala",
    country: "Cameroun",
    since: 2025,
    verified: true,
    categories: ["chaussures"],
    description:
      "Baskets, sandales et chaussures de ville pour toute la famille, du sport au bureau, à des prix qui respectent votre budget.",
  },
  {
    slug: "couture-ma-belle",
    name: "Couture Ma Belle",
    owner: "Rosine Atangana",
    city: "Yaoundé",
    country: "Cameroun",
    since: 2024,
    verified: true,
    categories: ["couture", "mode"],
    description:
      "Atelier de couture sur mesure et vente de tissus : pagnes wax, bazin riche et vêtements cousus pour les fêtes comme pour le quotidien.",
  },
  {
    slug: "auto-confiance",
    name: "Auto Confiance",
    owner: "Gaston Bidzanga",
    city: "Douala",
    country: "Cameroun",
    since: 2023,
    verified: true,
    categories: ["auto"],
    description:
      "Véhicules d'occasion contrôlés, avec historique et garantie mécanique de 3 mois. Essai possible sur rendez-vous.",
  },
  {
    slug: "cadeaux-and-co",
    name: "Cadeaux & Co",
    owner: "Mariam Traoré",
    city: "Abidjan",
    country: "Côte d'Ivoire",
    since: 2025,
    verified: false,
    categories: ["cadeaux"],
    description:
      "Idées cadeaux et objets personnalisés : tasses, gourdes isothermes, coffrets pour anniversaires, mariages et entreprises.",
  },
  {
    slug: "studio-crea",
    name: "Studio Créa Digital",
    owner: "Kevin Mballa",
    city: "Douala",
    country: "Cameroun",
    since: 2024,
    verified: true,
    categories: ["digital"],
    description:
      "Graphisme, identité visuelle et gestion de vos réseaux sociaux : nous aidons les petites entreprises à se faire remarquer en ligne.",
  },
  {
    slug: "prestige-events",
    name: "Prestige Events",
    owner: "Chantal Obiang",
    city: "Libreville",
    country: "Gabon",
    since: 2024,
    verified: false,
    categories: ["evenementiel"],
    description:
      "Organisation de mariages, anniversaires et événements d'entreprise : décoration, traiteur, animation et coordination le jour J.",
  },
];

export const boutiqueOf = (slug) => boutiques.find((boutique) => boutique.slug === slug) ?? null;

// stock : nombre d'unités, ou null pour une offre sans stock (service, formation).
export const products = [
  { id: "p01", image: "beurre-de-karite", shop: "beaute-nadia", category: "mode", name: "Beurre de karité pur 250 g", price: 3500, promo: 15, stock: 42, text: "Beurre de karité brut, non raffiné, pour la peau et les cheveux." },
  { id: "p02", image: "huile-de-coco", shop: "beaute-nadia", category: "sante", name: "Huile de coco vierge 500 ml", price: 4800, promo: 0, stock: 18, text: "Pressée à froid, multi-usages : soin, cuisine, cheveux." },
  { id: "p03", image: "coffret-soin-visage", shop: "beaute-nadia", category: "mode", name: "Coffret soin visage éclat", price: 12500, promo: 20, stock: 6, text: "Nettoyant, sérum et crème, pour un teint lumineux." },
  { id: "p04", image: "miel-de-foret", shop: "saveurs-du-terroir", category: "alimentation", name: "Miel de forêt 1 kg", price: 6000, promo: 0, stock: 30, text: "Miel naturel récolté en forêt, sans additif." },
  { id: "p05", image: "epices-du-pays", shop: "saveurs-du-terroir", category: "alimentation", name: "Pack épices du pays (6 sachets)", price: 4500, promo: 10, stock: 55, text: "Un assortiment pour relever tous vos plats." },
  { id: "p06", image: "huile-de-palme", shop: "saveurs-du-terroir", category: "alimentation", name: "Huile de palme rouge 1 L", price: 2200, promo: 0, stock: 0, text: "Huile artisanale, goût authentique." },
  { id: "p07", image: "serviettes-coton", shop: "maison-elegance", category: "maison", name: "Set de 6 serviettes en coton", price: 9000, promo: 25, stock: 14, text: "Coton épais, doux et absorbant." },
  { id: "p08", image: "lampe-rotin", shop: "maison-elegance", category: "maison", name: "Lampe de chevet en rotin", price: 15000, promo: 0, stock: 4, text: "Éclairage chaleureux, finition naturelle." },
  { id: "p09", image: "parure-de-lit", shop: "maison-elegance", category: "maison", name: "Parure de lit 2 places", price: 22000, promo: 12, stock: 9, text: "Housse de couette et deux taies, motifs africains." },
  { id: "p10", image: "ecouteurs-sans-fil", shop: "techplus-dakar", category: "electronique", name: "Écouteurs sans fil", price: 14500, promo: 30, stock: 25, text: "Autonomie 20 h, boîtier de charge inclus." },
  { id: "p11", image: "batterie-externe", shop: "techplus-dakar", category: "electronique", name: "Batterie externe 20 000 mAh", price: 11000, promo: 0, stock: 3, text: "Charge rapide, deux ports USB." },
  { id: "p12", image: "smartphone", shop: "techplus-dakar", category: "electronique", name: "Smartphone 64 Go", price: 85000, promo: 8, stock: 11, text: "Écran 6,5 pouces, double SIM, garantie 6 mois." },
  { id: "p13", image: "mais-en-grains", shop: "agrivert-cameroun", category: "agriculture", name: "Maïs en grains (sac de 50 kg)", price: 18000, promo: 0, stock: 120, text: "Maïs sec trié, idéal pour la farine ou l'élevage." },
  { id: "p14", image: "haricots-rouges", shop: "agrivert-cameroun", category: "gros", name: "Haricots rouges, lot de 500 kg", price: 260000, promo: 5, stock: 8, text: "Vente en gros, devis pour les quantités supérieures." },
  { id: "p15", image: "engrais-organique", shop: "agrivert-cameroun", category: "agriculture", name: "Engrais organique 25 kg", price: 7500, promo: 0, stock: 60, text: "Enrichit le sol, sans produit chimique." },
  { id: "p16", image: "sac-kente", shop: "atelier-kente", category: "artisanat", name: "Sac en tissu kenté", price: 13000, promo: 0, stock: 12, text: "Fait main, doublé, fermeture à zip." },
  { id: "p17", image: "pagne-tisse", shop: "atelier-kente", category: "mode", name: "Pagne tissé (6 yards)", price: 24000, promo: 15, stock: 7, text: "Tissage traditionnel aux couleurs vives." },
  { id: "p18", image: "collier-perles", shop: "atelier-kente", category: "artisanat", name: "Collier en perles artisanales", price: 5500, promo: 0, stock: 20, text: "Perles colorées assemblées à la main." },
  { id: "p19", image: "coaching-individuel", shop: "coach-business-pro", category: "services", name: "Séance de coaching individuel (1 h)", price: 15000, promo: 0, stock: null, text: "Faites le point sur votre activité et fixez vos priorités." },
  { id: "p20", image: "formation-plan-affaires", shop: "coach-business-pro", category: "formations", name: "Formation « Réussir son plan d'affaires »", price: 35000, promo: 20, stock: null, text: "Deux demi-journées en groupe, avec modèle de plan à remplir." },
  { id: "p21", image: "atelier-whatsapp", shop: "coach-business-pro", category: "formations", name: "Atelier vendre sur WhatsApp", price: 10000, promo: 0, stock: null, text: "Techniques pratiques pour vendre plus avec vos messages." },
  { id: "p22", image: "tisane-minceur", shop: "bien-etre-naturel", category: "sante", name: "Tisane minceur 30 sachets", price: 4000, promo: 10, stock: 35, text: "Mélange de plantes, sans sucre ajouté." },
  { id: "p23", image: "huile-citronnelle", shop: "bien-etre-naturel", category: "sante", name: "Huile essentielle de citronnelle 30 ml", price: 5200, promo: 0, stock: 16, text: "Naturelle, utile contre les moustiques." },
  { id: "p24", image: "gelules-moringa", shop: "bien-etre-naturel", category: "sante", name: "Gélules de moringa (60)", price: 7800, promo: 0, stock: 2, text: "Poudre de feuilles de moringa en gélules." },
  { id: "p25", image: "baskets-running", shop: "pieds-chics", category: "chaussures", name: "Baskets de running homme", price: 28000, promo: 15, stock: 20, text: "Semelle amortissante, tissu respirant, pointures 40 à 45." },
  { id: "p26", image: "sandales-cuir", shop: "pieds-chics", category: "chaussures", name: "Sandales en cuir femme", price: 12500, promo: 0, stock: 14, text: "Cuir souple, confortables toute la journée." },
  { id: "p27", image: "chaussures-ville", shop: "pieds-chics", category: "chaussures", name: "Chaussures de ville en cuir", price: 35000, promo: 10, stock: 6, text: "Élégantes et solides, idéales pour le bureau et les cérémonies." },
  { id: "p28", image: "robe-sur-mesure", shop: "couture-ma-belle", category: "couture", name: "Robe cousue sur mesure (wax)", price: 25000, promo: 0, stock: null, text: "Prise de mesures, coupe de votre choix, livraison en 7 jours." },
  { id: "p29", image: "ensemble-couture", shop: "couture-ma-belle", category: "couture", name: "Ensemble chemise et pantalon cousu", price: 30000, promo: 0, stock: null, text: "Ensemble homme cousu main, tissu au choix." },
  { id: "p30", image: "pagne-wax", shop: "couture-ma-belle", category: "couture", name: "Pagne wax (6 yards)", price: 15000, promo: 10, stock: 40, text: "Wax de qualité, couleurs qui tiennent au lavage." },
  { id: "p31", image: "bazin-riche", shop: "couture-ma-belle", category: "couture", name: "Bazin riche (5 m)", price: 20000, promo: 0, stock: 12, text: "Bazin brillant, parfait pour les grandes occasions." },
  { id: "p32", image: "berline-occasion", shop: "auto-confiance", category: "auto", name: "Berline Toyota Corolla 2014", price: 4500000, promo: 0, stock: 1, text: "Essence, boîte manuelle, 120 000 km, climatisation, papiers à jour." },
  { id: "p33", image: "suv-occasion", shop: "auto-confiance", category: "auto", name: "SUV compact Hyundai Tucson 2016", price: 6500000, promo: 5, stock: 2, text: "Boîte automatique, 90 000 km, entretien suivi." },
  { id: "p34", image: "gobelet-isotherme", shop: "cadeaux-and-co", category: "cadeaux", name: "Gobelet isotherme 1,2 L (type Stanley)", price: 18000, promo: 20, stock: 25, text: "Garde le froid 24 h et le chaud 12 h, avec poignée et paille." },
  { id: "p35", image: "tasse-personnalisee", shop: "cadeaux-and-co", category: "cadeaux", name: "Tasse personnalisée avec photo", price: 4500, promo: 0, stock: 60, text: "Votre photo ou votre message imprimé, délai de 3 jours." },
  { id: "p36", image: "coffret-cadeau", shop: "cadeaux-and-co", category: "cadeaux", name: "Coffret cadeau anniversaire", price: 16000, promo: 0, stock: 9, text: "Tasse, bougie parfumée et carte personnalisée dans un joli coffret." },
  { id: "p37", image: "creation-logo", shop: "studio-crea", category: "digital", name: "Création de logo professionnel", price: 40000, promo: 0, stock: null, text: "Trois propositions, deux retouches, fichiers prêts à imprimer." },
  { id: "p38", image: "community-management", shop: "studio-crea", category: "digital", name: "Community management (1 mois)", price: 60000, promo: 15, stock: null, text: "Publications, réponses aux messages et rapport mensuel sur vos pages." },
  { id: "p39", image: "affiche-flyer", shop: "studio-crea", category: "digital", name: "Affiche ou flyer publicitaire", price: 12000, promo: 0, stock: null, text: "Un visuel soigné pour votre événement ou votre promotion." },
  { id: "p40", image: "mariage-organisation", shop: "prestige-events", category: "evenementiel", name: "Organisation de mariage (forfait)", price: 450000, promo: 0, stock: null, text: "De la décoration à la coordination le jour J, selon votre budget." },
  { id: "p41", image: "decoration-anniversaire", shop: "prestige-events", category: "evenementiel", name: "Décoration d'anniversaire", price: 75000, promo: 10, stock: null, text: "Ballons, arche, table de gâteau et mise en place complète." },
  { id: "p42", image: "evenement-entreprise", shop: "prestige-events", category: "evenementiel", name: "Coordination d'événement d'entreprise", price: 250000, promo: 0, stock: null, text: "Lancement, séminaire ou soirée : nous gérons les prestataires et le déroulé." },
];

export const reviews = [
  { id: "r01", shop: "beaute-nadia", author: "Carine M.", rating: 5, date: "2026-09-18", text: "Le beurre de karité est excellent, ma peau est très douce. Livraison rapide." },
  { id: "r02", shop: "beaute-nadia", author: "Estelle B.", rating: 4, date: "2026-08-30", text: "Très bons produits et de bons conseils. Un peu d'attente sur le coffret." },
  { id: "r03", shop: "saveurs-du-terroir", author: "Rodrigue T.", rating: 5, date: "2026-10-02", text: "Le miel est délicieux et vraiment naturel. Je recommande." },
  { id: "r04", shop: "saveurs-du-terroir", author: "Mireille A.", rating: 5, date: "2026-09-09", text: "Les épices parfument tous mes plats. Vendeur sérieux." },
  { id: "r05", shop: "saveurs-du-terroir", author: "Hervé N.", rating: 4, date: "2026-07-21", text: "Bonne qualité, emballage soigné." },
  { id: "r06", shop: "maison-elegance", author: "Léa O.", rating: 4, date: "2026-09-25", text: "Les serviettes sont belles et épaisses, conformes à la photo." },
  { id: "r07", shop: "techplus-dakar", author: "Ibrahima S.", rating: 5, date: "2026-10-11", text: "Téléphone neuf, bien configuré, et le vendeur m'a aidé à l'installer." },
  { id: "r08", shop: "techplus-dakar", author: "Fatou D.", rating: 4, date: "2026-09-03", text: "Bon rapport qualité-prix pour les écouteurs." },
  { id: "r09", shop: "techplus-dakar", author: "Cheikh B.", rating: 3, date: "2026-08-14", text: "Produit correct, livraison un peu longue." },
  { id: "r10", shop: "agrivert-cameroun", author: "Alain K.", rating: 5, date: "2026-10-05", text: "Maïs de très bonne qualité, prix juste pour une grosse commande." },
  { id: "r11", shop: "agrivert-cameroun", author: "Pauline E.", rating: 5, date: "2026-09-12", text: "Livraison dans les délais, produit propre et bien trié." },
  { id: "r12", shop: "atelier-kente", author: "Mariam T.", rating: 5, date: "2026-10-08", text: "Le sac est magnifique, vraiment fait main." },
  { id: "r13", shop: "coach-business-pro", author: "Thierry M.", rating: 5, date: "2026-10-14", text: "Une séance claire et utile, j'ai enfin structuré mon activité." },
  { id: "r14", shop: "coach-business-pro", author: "Grâce O.", rating: 5, date: "2026-09-20", text: "La formation sur le plan d'affaires m'a fait gagner beaucoup de temps." },
  { id: "r15", shop: "bien-etre-naturel", author: "Sènami A.", rating: 4, date: "2026-09-29", text: "Tisane agréable, effet doux. Je rachèterai." },
];

// ----------------------------------------------------------------------

// Minuscules, sans accents : "Épices" et "epices" se trouvent mutuellement.
export const normalize = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Prix à payer : le prix remise déduite (arrondi au franc).
export const finalPrice = (product) =>
  product.promo > 0 ? Math.round(product.price * (1 - product.promo / 100)) : product.price;

// État du stock : "unlimited" (service, formation), "out", "low" (5 ou moins), "in".
export function stockState(product) {
  if (product.stock === null) return "unlimited";
  if (product.stock <= 0) return "out";
  if (product.stock <= 5) return "low";
  return "in";
}

export const productsOf = (slug) => products.filter((product) => product.shop === slug);
// Photos (voir l'en-tête de ce fichier) : les adresses à essayer, dans l'ordre.
export const productPhotos = (product) => [
  `/marketplace/produits/${product.image}.jpg`,
  `/marketplace/categories/${product.category}.jpg`,
];
export const boutiqueCover = (boutique) => [
  `/marketplace/boutiques/${boutique.slug}.jpg`,
  `/marketplace/categories/${boutique.categories[0]}.jpg`,
];
export const boutiqueLogo = (boutique) => `/marketplace/boutiques/${boutique.slug}-logo.jpg`;

export const reviewsOf = (slug) => reviews.filter((review) => review.shop === slug);

export function ratingOf(slug) {
  const list = reviewsOf(slug);
  if (list.length === 0) return { average: 0, count: 0 };
  const sum = list.reduce((total, review) => total + review.rating, 0);
  return { average: sum / list.length, count: list.length };
}

// Visuel de la boutique : celui de sa première catégorie.
export const toneOfBoutique = (boutique) => categoryOf(boutique.categories[0]).tone;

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
