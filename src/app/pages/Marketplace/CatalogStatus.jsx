// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowPathIcon, BuildingStorefrontIcon, ExclamationTriangleIcon } from "@heroicons/react/24/solid";

// Local Imports
import { reloadCatalogue } from "./marketplaceData";

// ----------------------------------------------------------------------

// Ce qu'on montre tant que le catalogue n'est pas là : chargement, erreur (avec
// « Réessayer »), ou Marketplace encore vide (avec l'invitation à ouvrir sa
// boutique). Renvoie null quand le catalogue est prêt et non vide.
export function CatalogStatus({ catalog }) {
  const { t } = useTranslation();

  if (catalog.status === "idle" || catalog.status === "loading") {
    return (
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label={t("marketplace.catalog.loading")}>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-56 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-black/5" />
        ))}
      </div>
    );
  }

  if (catalog.status === "error") {
    return (
      <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
        <ExclamationTriangleIcon aria-hidden="true" className="mx-auto size-10 text-amber-500" />
        <p className="mt-3 text-sm font-bold text-gray-900">{t("marketplace.catalog.errorTitle")}</p>
        <p className="mt-1 text-sm text-gray-500">{catalog.error?.message || t("marketplace.catalog.errorText")}</p>
        <button
          type="button"
          onClick={() => reloadCatalogue()}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
        >
          <ArrowPathIcon aria-hidden="true" className="size-4" />
          {t("marketplace.catalog.retry")}
        </button>
      </div>
    );
  }

  if (catalog.boutiques.length === 0) {
    return (
      <div className="mt-6 rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5">
        <BuildingStorefrontIcon aria-hidden="true" className="mx-auto size-12 text-[#EE7115]" />
        <p className="mt-3 text-base font-bold text-gray-900">{t("marketplace.catalog.emptyTitle")}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{t("marketplace.catalog.emptyText")}</p>
        <Link
          to="/membre/marketplace/ma-boutique"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#EE7115] px-6 py-3 text-sm font-semibold text-white hover:bg-[#d9650f]"
        >
          <BuildingStorefrontIcon aria-hidden="true" className="size-4" />
          {t("marketplace.catalog.openShop")}
        </Link>
      </div>
    );
  }

  return null;
}

CatalogStatus.propTypes = { catalog: PropTypes.object.isRequired };
