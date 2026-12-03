// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { CheckBadgeIcon, MapPinIcon, StarIcon } from "@heroicons/react/24/solid";

// Local Imports
import { BoutiqueLogo } from "./BoutiqueLogo";
import { CoverArt } from "./CoverArt";
import { boutiqueCover, productsOf, ratingOf, toneOfBoutique } from "./marketplaceData";

// ----------------------------------------------------------------------

// Carte d'une boutique dans le catalogue : couverture, logo, nom, ville, note
// moyenne, nombre d'articles. Mène à la page de la boutique.
export function BoutiqueCard({ boutique }) {
  const { t } = useTranslation();
  const { average, count } = ratingOf(boutique.slug);
  const total = productsOf(boutique.slug).length;
  return (
    <Link
      to={`/membre/marketplace/boutique/${boutique.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md"
    >
      <div className="relative">
        <CoverArt
          category={boutique.categories[0]}
          tone={toneOfBoutique(boutique)}
          sources={boutiqueCover(boutique)}
          className="h-24 w-full"
          iconClass="size-10"
        />
        <BoutiqueLogo boutique={boutique} size="size-14" className="absolute -bottom-7 left-4 ring-4 ring-white" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-4 pb-4 pt-9">
        <p className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
          <span className="truncate">{boutique.name}</span>
          {boutique.verified && (
            <CheckBadgeIcon aria-label={t("marketplace.boutique.verified")} className="size-4 shrink-0 text-[#52A2DF]" />
          )}
        </p>
        <p className="flex items-center gap-1 text-xs text-gray-500">
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">
            {boutique.city}, {boutique.country}
          </span>
        </p>
        <p className="line-clamp-2 text-xs leading-relaxed text-gray-500">{boutique.description}</p>
        <p className="mt-auto flex items-center justify-between pt-2 text-xs font-semibold text-gray-600">
          <span className="inline-flex items-center gap-1">
            <StarIcon aria-hidden="true" className="size-3.5 text-amber-400" />
            {count > 0 ? t("marketplace.boutique.ratingShort", { average: average.toFixed(1), count }) : t("marketplace.boutique.noReviewsShort")}
          </span>
          <span className="text-gray-400">{t("marketplace.boutique.articles", { count: total })}</span>
        </p>
      </div>
    </Link>
  );
}

BoutiqueCard.propTypes = { boutique: PropTypes.object.isRequired };
