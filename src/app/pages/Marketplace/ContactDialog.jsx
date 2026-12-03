// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { CheckCircleIcon, XMarkIcon } from "@heroicons/react/24/solid";

// ----------------------------------------------------------------------

// « Contacter le vendeur » : un message court adressé à la boutique, avec
// l'article concerné s'il y en a un. La messagerie n'est pas encore branchée au
// backend : l'envoi est simulé (le message n'est conservé nulle part) et la
// confirmation le dit. "target" : { shop, product? } ; null = fermé.
function ContactForm({ target, onClose }) {
  const { t } = useTranslation();
  const { shop, product } = target;
  const [message, setMessage] = useState(
    product
      ? t("marketplace.contact.prefillProduct", { product: product.name })
      : t("marketplace.contact.prefillShop", { shop: shop.name }),
  );
  const [sent, setSent] = useState(false);

  return (
    <Dialog open onClose={onClose} className="relative z-[60]">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-end justify-center overflow-y-auto sm:items-center sm:p-6">
        <DialogPanel className="relative w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("marketplace.close")}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-gray-400 hover:text-gray-900"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
          </button>

          {sent ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircleIcon aria-hidden="true" className="size-12 text-emerald-500" />
              <DialogTitle className="text-base font-bold text-gray-900">{t("marketplace.contact.sentTitle")}</DialogTitle>
              <p className="text-sm text-gray-500">{t("marketplace.contact.sentText", { shop: shop.name })}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 rounded-full bg-[#EE7115] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f]"
              >
                {t("marketplace.close")}
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (message.trim()) setSent(true);
              }}
            >
              <DialogTitle className="pr-8 text-base font-bold text-gray-900">
                {t("marketplace.contact.title", { shop: shop.name })}
              </DialogTitle>
              <p className="mt-1 text-sm text-gray-500">{t("marketplace.contact.hint", { owner: shop.owner })}</p>
              <label className="mt-4 block">
                <span className="sr-only">{t("marketplace.contact.label")}</span>
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={5}
                  className="w-full resize-none rounded-2xl border-0 bg-gray-50 p-4 text-sm text-gray-700 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#52A2DF]"
                />
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-900">
                  {t("marketplace.contact.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="rounded-full bg-[#EE7115] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f] disabled:bg-gray-200 disabled:text-gray-400"
                >
                  {t("marketplace.contact.send")}
                </button>
              </div>
            </form>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}

export function ContactDialog({ target, onClose }) {
  if (!target) return null;
  return <ContactForm target={target} onClose={onClose} />;
}

ContactForm.propTypes = { target: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };
ContactDialog.propTypes = { target: PropTypes.object, onClose: PropTypes.func.isRequired };
