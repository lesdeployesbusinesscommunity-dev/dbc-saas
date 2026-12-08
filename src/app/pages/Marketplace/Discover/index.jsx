// Import Dependencies
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { Page } from "components/shared/Page";
import { BoutiqueCard } from "../BoutiqueCard";
import { ContactDialog } from "../ContactDialog";
import { ProductCard } from "../ProductCard";
import { ProductDialog } from "../ProductDialog";
import { CatalogStatus } from "../CatalogStatus";
import {
  boutiqueMatches,
  categories,
  finalPrice,
  productMatches,
  useMarketplaceCatalog,
} from "../marketplaceData";

// ----------------------------------------------------------------------

// « Découvrir » : la vitrine de la Marketplace, comme une boutique en ligne.
// Une grande barre de recherche, les catégories, le catalogue des boutiques
// puis les articles (avec tri). Rien n'est enregistré : la recherche, la
// catégorie et le tri ne vivent que le temps de la visite.
const sorts = ["relevance", "priceAsc", "priceDesc", "promo"];

function sortProducts(list, sort) {
  const copy = [...list];
  if (sort === "priceAsc") return copy.sort((a, b) => finalPrice(a) - finalPrice(b));
  if (sort === "priceDesc") return copy.sort((a, b) => finalPrice(b) - finalPrice(a));
  if (sort === "promo") return copy.sort((a, b) => b.promo - a.promo);
  return copy;
}

function SectionTitle({ title, count }) {
  return (
    <div className="flex items-baseline gap-2">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {typeof count === "number" && <span className="text-sm font-semibold text-gray-400">{count}</span>}
    </div>
  );
}

export default function MarketplaceDiscover() {
  const { t } = useTranslation();
  const catalog = useMarketplaceCatalog();
  const { boutiques, products } = catalog;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("relevance");
  const [openProduct, setOpenProduct] = useState(null);
  const [contact, setContact] = useState(null);

  const filtering = query.trim() !== "" || category !== "all";

  const foundBoutiques = useMemo(
    () =>
      boutiques.filter(
        (boutique) =>
          boutiqueMatches(boutique, query) && (category === "all" || boutique.categories.includes(category)),
      ),
    [boutiques, query, category],
  );

  const foundProducts = useMemo(
    () =>
      sortProducts(
        products.filter((product) => productMatches(product, query) && (category === "all" || product.category === category)),
        sort,
      ),
    [products, query, category, sort],
  );

  const promos = useMemo(
    () => products.filter((product) => product.promo > 0).sort((a, b) => b.promo - a.promo).slice(0, 4),
    [products],
  );

  // Chargement, erreur, ou Marketplace encore vide : voir CatalogStatus.
  if (catalog.status !== "ready" || boutiques.length === 0) {
    return (
      <Page title={t("marketplace.discover.title")}>
        <h1 className="text-xl font-bold text-gray-900">{t("marketplace.discover.title")}</h1>
        <CatalogStatus catalog={catalog} />
      </Page>
    );
  }

  const openContact = (shop, product) => {
    setOpenProduct(null);
    setContact({ shop, product });
  };

  return (
    <Page title={t("marketplace.discover.title")}>
      <h1 className="sr-only">{t("marketplace.discover.title")}</h1>

      <form role="search" onSubmit={(event) => event.preventDefault()} className="relative">
        <label>
          <span className="sr-only">{t("marketplace.discover.searchLabel")}</span>
          <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("marketplace.discover.searchPlaceholder")}
            className="w-full rounded-full border-0 bg-white py-4 pl-14 pr-12 text-sm text-gray-700 shadow-sm outline-none ring-1 ring-black/5 placeholder:text-gray-400 focus:ring-2 focus:ring-[#52A2DF] sm:text-base"
          />
        </label>
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("marketplace.discover.clear")}
            className="absolute right-4 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:text-gray-900"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
          </button>
        )}
      </form>

      <nav aria-label={t("marketplace.discover.categoriesLabel")} className="-mx-4 mt-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        <ul className="flex gap-2 sm:flex-wrap">
          {[{ key: "all" }, ...categories].map(({ key, Icon }) => {
            const active = category === key;
            return (
              <li key={key} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(key)}
                  className={clsx(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    active ? "bg-[#EE7115] text-white shadow-sm" : "bg-white text-gray-600 ring-1 ring-black/5 hover:bg-gray-50",
                  )}
                >
                  {Icon && <Icon aria-hidden="true" className="size-4" />}
                  {key === "all" ? t("marketplace.discover.allCategories") : t(`marketplace.categories.${key}`)}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {!filtering && promos.length > 0 && (
        <section aria-labelledby="discover-promos" className="mt-8">
          <h2 id="discover-promos" className="text-base font-bold text-gray-900">
            {t("marketplace.discover.promosTitle")}
          </h2>
          <p className="mt-1 text-sm text-gray-500">{t("marketplace.discover.promosText")}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {promos.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={setOpenProduct} />
            ))}
          </div>
        </section>
      )}

      <section aria-label={t("marketplace.discover.boutiquesTitle")} className="mt-8">
        <SectionTitle title={t("marketplace.discover.boutiquesTitle")} count={foundBoutiques.length} />
        {foundBoutiques.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {foundBoutiques.map((boutique) => (
              <BoutiqueCard key={boutique.slug} boutique={boutique} />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-500">{t("marketplace.discover.noBoutiques")}</p>
        )}
      </section>

      <section aria-label={t("marketplace.discover.articlesTitle")} className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle title={t("marketplace.discover.articlesTitle")} count={foundProducts.length} />
          <label className="flex items-center gap-2 text-sm text-gray-500">
            {t("marketplace.discover.sortLabel")}
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="rounded-full border-0 bg-white py-2 pl-4 pr-9 text-sm font-semibold text-gray-700 shadow-sm outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#52A2DF]"
            >
              {sorts.map((key) => (
                <option key={key} value={key}>
                  {t(`marketplace.discover.sorts.${key}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {foundProducts.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {foundProducts.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={setOpenProduct} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
            <p className="text-sm font-bold text-gray-900">{t("marketplace.discover.emptyTitle")}</p>
            <p className="mt-1 text-sm text-gray-500">{t("marketplace.discover.emptyText")}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
              className="mt-4 rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
            >
              {t("marketplace.discover.reset")}
            </button>
          </div>
        )}
      </section>

      <ProductDialog product={openProduct} onClose={() => setOpenProduct(null)} onContact={openContact} />
      <ContactDialog target={contact} onClose={() => setContact(null)} />
    </Page>
  );
}
