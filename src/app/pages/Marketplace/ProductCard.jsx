// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import clsx from "clsx";

// Local Imports
import { formatMoney } from "app/pages/Simulateur/data";
import { CoverArt } from "./CoverArt";
import { boutiqueOf, finalPrice, productPhotos, stockState } from "./marketplaceData";

// ----------------------------------------------------------------------

const stockStyles = {
  in: "text-emerald-600",
  low: "text-amber-600",
  out: "text-red-500",
  unlimited: "text-sky-600",
};

// Mention de stock : « En stock », « Plus que 3 », « Rupture de stock » ou, pour
// un service / une formation, « Disponible ».
export function StockLabel({ product, className }) {
  const { t } = useTranslation();
  const state = stockState(product);
  return (
    <span className={clsx("text-xs font-semibold", stockStyles[state], className)}>
      {state === "low" ? t("marketplace.stock.low", { count: product.stock }) : t(`marketplace.stock.${state}`)}
    </span>
  );
}

// Prix de l'article : le prix payé, et le prix d'origine barré en cas de promotion.
export function PriceTag({ product, size = "md" }) {
  const price = finalPrice(product);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={clsx("font-extrabold text-gray-900", size === "lg" ? "text-2xl" : "text-base")}>{formatMoney(price)}</span>
      {product.promo > 0 && <span className="text-xs text-gray-400 line-through">{formatMoney(product.price)}</span>}
    </p>
  );
}

// Carte d'un article, comme dans une boutique en ligne : visuel, pastille de
// promotion, nom, prix, stock, et la boutique qui le vend. Un clic sur la carte
// ouvre sa fiche (ProductDialog) ; le nom de la boutique mène à sa page.
export function ProductCard({ product, onOpen }) {
  const { t } = useTranslation();
  const shop = boutiqueOf(product.shop);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md">
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="flex flex-1 flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-[#52A2DF]"
      >
        <span className="relative block">
          <CoverArt category={product.category} sources={productPhotos(product)} className="aspect-[4/3] w-full" iconClass="size-12" />
          {product.promo > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-[#EE7115] px-2.5 py-1 text-xs font-extrabold text-white shadow">
              {t("marketplace.product.promo", { percent: product.promo })}
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1.5 p-4 pb-2">
          <span className="line-clamp-2 min-h-[2.5rem] text-sm font-bold text-gray-900">{product.name}</span>
          <PriceTag product={product} />
          <StockLabel product={product} />
        </span>
      </button>
      {shop && (
        <Link
          to={`/membre/marketplace/boutique/${shop.slug}`}
          className="mx-4 mb-4 mt-1 truncate border-t border-gray-100 pt-3 text-xs font-semibold text-gray-500 hover:text-[#EE7115]"
        >
          {t("marketplace.product.soldBy", { shop: shop.name })}
        </Link>
      )}
    </article>
  );
}

StockLabel.propTypes = { product: PropTypes.object.isRequired, className: PropTypes.string };
PriceTag.propTypes = { product: PropTypes.object.isRequired, size: PropTypes.oneOf(["md", "lg"]) };
ProductCard.propTypes = { product: PropTypes.object.isRequired, onOpen: PropTypes.func.isRequired };
