// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { ChatBubbleLeftRightIcon, XMarkIcon } from "@heroicons/react/24/solid";

// Local Imports
import { CoverArt } from "./CoverArt";
import { PriceTag, StockLabel } from "./ProductCard";
import { boutiqueOf, productPhotos } from "./marketplaceData";

// ----------------------------------------------------------------------

// Fiche d'un article : visuel, nom, prix et promotion, stock, description, la
// boutique, et deux actions : contacter le vendeur, ou aller voir sa boutique.
// La commande (panier, paiement) n'est pas encore ouverte : le bouton est là,
// grisé, pour montrer la suite.
export function ProductDialog({ product, onClose, onContact }) {
  const { t } = useTranslation();
  const shop = product ? boutiqueOf(product.shop) : null;
  if (!product || !shop) return null;

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6">
        <DialogPanel className="relative w-full max-w-3xl overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("marketplace.close")}
            className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-gray-500 shadow hover:text-gray-900"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
          </button>
          <div className="grid sm:grid-cols-2">
            <CoverArt category={product.category} sources={productPhotos(product)} className="aspect-[4/3] w-full sm:aspect-auto sm:min-h-[22rem]" iconClass="size-20" />
            <div className="flex flex-col gap-4 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#EE7115]">
                  {t(`marketplace.categories.${product.category}`)}
                </p>
                <DialogTitle className="mt-1 text-lg font-bold text-gray-900">{product.name}</DialogTitle>
              </div>
              <div className="space-y-1">
                <PriceTag product={product} size="lg" />
                {product.promo > 0 && (
                  <p className="text-xs font-semibold text-[#EE7115]">{t("marketplace.product.promoLine", { percent: product.promo })}</p>
                )}
                <StockLabel product={product} />
              </div>
              <p className="text-sm leading-relaxed text-gray-500">{product.text}</p>
              <p className="text-sm text-gray-500">
                {t("marketplace.product.soldByLabel")}{" "}
                <Link to={`/membre/marketplace/boutique/${shop.slug}`} className="font-bold text-gray-900 hover:text-[#EE7115]">
                  {shop.name}
                </Link>{" "}
                · {shop.city}
              </p>
              <div className="mt-auto flex flex-col gap-2">
                <button
                  type="button"
                  disabled
                  className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-400"
                >
                  {t("marketplace.product.orderSoon")}
                </button>
                <button
                  type="button"
                  onClick={() => onContact(shop, product)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#d9650f]"
                >
                  <ChatBubbleLeftRightIcon aria-hidden="true" className="size-4" />
                  {t("marketplace.contact.button")}
                </button>
                <Link
                  to={`/membre/marketplace/boutique/${shop.slug}`}
                  className="rounded-full px-5 py-2.5 text-center text-sm font-semibold text-gray-600 ring-1 ring-black/10 hover:bg-gray-50"
                >
                  {t("marketplace.product.viewShop")}
                </Link>
              </div>
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}

ProductDialog.propTypes = {
  product: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onContact: PropTypes.func.isRequired,
};
