// Import Dependencies
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeftIcon,
  BuildingStorefrontIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
} from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { Page } from "components/shared/Page";
import { Avatar } from "app/pages/Admin/components/Avatar";
import { currentMember } from "app/pages/Membre/currentMember";
import { BoutiqueLogo } from "../BoutiqueLogo";
import { CatalogStatus } from "../CatalogStatus";
import { ReviewForm } from "../ReviewForm";
import { ContactDialog } from "../ContactDialog";
import { CoverArt } from "../CoverArt";
import { ProductCard } from "../ProductCard";
import { ProductDialog } from "../ProductDialog";
import { ShareBox } from "../ShareBox";
import { StarRating } from "../StarRating";
import {
  boutiqueCover,
  boutiqueOf,
  categoryOf,
  normalize,
  productsOf,
  ratingOf,
  reviewsOf,
  toneOfBoutique,
  useMarketplaceCatalog,
} from "../marketplaceData";

// ----------------------------------------------------------------------

// La page d'une boutique (/membre/marketplace/boutique/:slug), côté acheteur :
// couverture et logo, nom, ville, note, présentation, catalogue (prix,
// promotions, stock), avis des clients, bouton « Contacter le vendeur » et lien
// à partager. L'historique des commandes et les statistiques de vente ne sont
// pas montrés ici : ils sont réservés au vendeur, dans « Ma boutique ».
function NotFound() {
  const { t } = useTranslation();
  return (
    <Page title={t("marketplace.boutique.notFoundTitle")}>
      <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5">
        <p className="text-base font-bold text-gray-900">{t("marketplace.boutique.notFoundTitle")}</p>
        <p className="mt-1 text-sm text-gray-500">{t("marketplace.boutique.notFoundText")}</p>
        <Link
          to="/membre/marketplace/decouvrir"
          className="mt-5 inline-flex rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
        >
          {t("marketplace.nav.discover")}
        </Link>
      </div>
    </Page>
  );
}

// Le serveur renvoie la date de l'avis au format AAAA-MM-JJ.
const dateFormat = (iso, lng) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(lng === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });

function BoutiqueView({ boutique }) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [openProduct, setOpenProduct] = useState(null);
  const [contact, setContact] = useState(null);

  const all = productsOf(boutique.slug);
  const reviews = reviewsOf(boutique.slug);
  const { average, count } = ratingOf(boutique.slug);
  const shown = useMemo(
    () =>
      all.filter(
        (product) =>
          (category === "all" || product.category === category) &&
          (normalize(query) === "" ||
            normalize(product.name).includes(normalize(query)) ||
            normalize(product.text).includes(normalize(query))),
      ),
    [all, category, query],
  );
  const shopCategories = [...new Set(all.map((product) => product.category))];

  const openContact = (shop, product) => {
    setOpenProduct(null);
    setContact({ shop, product });
  };
  const contactShop = () => setContact({ shop: boutique });
  // Sa propre boutique : pas de « Contacter » ni d'avis, un lien vers « Ma boutique ».
  const mine = Boolean(currentMember.id) && boutique.ownerId === currentMember.id;
  const myReview = reviews.find((review) => review.authorId === currentMember.id) ?? null;

  return (
    <Page title={boutique.name}>
      <Link
        to="/membre/marketplace/decouvrir"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition-colors hover:text-gray-900"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
        {t("marketplace.nav.discover")}
      </Link>

      <div className="relative mt-3">
        <CoverArt
          category={boutique.categories[0]}
          tone={toneOfBoutique(boutique)}
          sources={boutiqueCover(boutique)}
          className="h-36 w-full rounded-3xl sm:h-52"
          iconClass="size-16"
        />
        <BoutiqueLogo boutique={boutique} size="size-20 sm:size-24" className="absolute -bottom-10 left-5 text-xl ring-4 ring-[#FAF7F4] sm:left-8" />
      </div>

      <header className="mt-12 flex flex-wrap items-start justify-between gap-4 sm:pl-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xl font-bold text-gray-900">
            <span>{boutique.name}</span>
            {boutique.verified && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#52A2DF]/10 px-2.5 py-1 text-xs font-bold text-[#52A2DF]">
                <CheckBadgeIcon aria-hidden="true" className="size-4" />
                {t("marketplace.boutique.verified")}
              </span>
            )}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <span className="inline-flex items-center gap-1">
              <MapPinIcon aria-hidden="true" className="size-4" />
              {boutique.city}, {boutique.country}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDaysIcon aria-hidden="true" className="size-4" />
              {t("marketplace.boutique.since", { year: boutique.since })}
            </span>
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm">
            {count > 0 ? (
              <>
                <StarRating value={average} label={t("marketplace.boutique.ratingLabel", { average: average.toFixed(1) })} />
                <span className="font-bold text-gray-900">{average.toFixed(1)}</span>
                <span className="text-gray-500">{t("marketplace.boutique.reviewsCount", { count })}</span>
              </>
            ) : (
              <span className="text-gray-500">{t("marketplace.boutique.noReviews")}</span>
            )}
          </p>
        </div>
        {mine ? (
          <Link
            to="/membre/marketplace/ma-boutique"
            className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-700"
          >
            <BuildingStorefrontIcon aria-hidden="true" className="size-4" />
            {t("marketplace.boutique.manage")}
          </Link>
        ) : (
          <button
            type="button"
            onClick={contactShop}
            className="inline-flex items-center gap-2 rounded-full bg-[#EE7115] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#d9650f]"
          >
            <ChatBubbleLeftRightIcon aria-hidden="true" className="size-4" />
            {t("marketplace.contact.button")}
          </button>
        )}
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="boutique-about">
            <h2 id="boutique-about" className="text-base font-bold text-gray-900">
              {t("marketplace.boutique.about")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{boutique.description}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {boutique.categories.map((key) => (
                <li key={key} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-600 ring-1 ring-black/5">
                  {t(`marketplace.categories.${key}`)}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="boutique-catalog">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="boutique-catalog" className="text-base font-bold text-gray-900">
                {t("marketplace.boutique.catalog")} <span className="text-sm font-semibold text-gray-400">{shown.length}</span>
              </h2>
              <label className="relative w-full sm:w-64">
                <span className="sr-only">{t("marketplace.boutique.searchLabel")}</span>
                <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("marketplace.boutique.searchPlaceholder")}
                  className="w-full rounded-full border-0 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-700 shadow-sm outline-none ring-1 ring-black/5 placeholder:text-gray-400 focus:ring-2 focus:ring-[#52A2DF]"
                />
              </label>
            </div>
            {shopCategories.length > 1 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {["all", ...shopCategories].map((key) => {
                  const active = category === key;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(key)}
                        className={clsx(
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                          active ? "bg-[#EE7115] text-white" : "bg-white text-gray-600 ring-1 ring-black/5 hover:bg-gray-50",
                        )}
                      >
                        {key === "all" ? t("marketplace.discover.allCategories") : t(`marketplace.categories.${categoryOf(key).key}`)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {shown.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {shown.map((product) => (
                  <ProductCard key={product.id} product={product} onOpen={setOpenProduct} />
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">{t("marketplace.boutique.noArticles")}</p>
            )}
          </section>

          <section aria-labelledby="boutique-reviews">
            <h2 id="boutique-reviews" className="text-base font-bold text-gray-900">
              {t("marketplace.boutique.reviews")} <span className="text-sm font-semibold text-gray-400">{count}</span>
            </h2>
            {!mine && <ReviewForm key={myReview?.id ?? "new"} slug={boutique.slug} existing={myReview} />}
            {reviews.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-3">
                        <Avatar name={review.author} size="size-8" />
                        <span className="text-sm font-bold text-gray-900">{review.author}</span>
                      </p>
                      <p className="flex items-center gap-2 text-xs text-gray-400">
                        <StarRating value={review.rating} label={t("marketplace.boutique.ratingOutOf", { rating: review.rating })} />
                        {dateFormat(review.date, i18n.language)}
                      </p>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{review.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-gray-500">{t("marketplace.boutique.noReviews")}</p>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <ShareBox boutique={boutique} />
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <p className="text-sm font-bold text-gray-900">{t("marketplace.boutique.seller")}</p>
            <p className="mt-3 flex items-center gap-3">
              <Avatar name={boutique.owner} size="size-10" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-gray-900">{boutique.owner}</span>
                <span className="block text-xs text-gray-500">{t("marketplace.boutique.memberDbc")}</span>
              </span>
            </p>
          </div>
        </aside>
      </div>

      <ProductDialog product={openProduct} onClose={() => setOpenProduct(null)} onContact={openContact} />
      <ContactDialog target={contact} onClose={() => setContact(null)} />
    </Page>
  );
}

export default function MarketplaceBoutique() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const catalog = useMarketplaceCatalog();
  if (catalog.status !== "ready") {
    return (
      <Page title={t("marketplace.nav.discover")}>
        <CatalogStatus catalog={catalog} />
      </Page>
    );
  }
  const boutique = boutiqueOf(slug);
  return boutique ? <BoutiqueView key={boutique.slug} boutique={boutique} /> : <NotFound />;
}
