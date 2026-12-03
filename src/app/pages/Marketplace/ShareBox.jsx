// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { CheckIcon, ChatBubbleOvalLeftEllipsisIcon, LinkIcon, ShareIcon } from "@heroicons/react/24/solid";

// ----------------------------------------------------------------------

// Le lien personnel de la boutique, à partager : copier le lien, l'envoyer sur
// WhatsApp ou le publier sur Facebook (ouverts dans un nouvel onglet, par le
// clic de la personne). Le lien est l'adresse de la boutique dans la
// Marketplace : tant qu'une page publique n'existe pas, il demande de se
// connecter à DBC pour s'ouvrir.
export function ShareBox({ boutique }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/membre/marketplace/boutique/${boutique.slug}`;
  const text = t("marketplace.share.message", { shop: boutique.name });

  const open = (href) => window.open(href, "_blank", "noopener,noreferrer");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // presse-papiers indisponible : le lien reste affiché pour le copier à la main
    }
  };

  const buttonClass =
    "inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors";

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <p className="flex items-center gap-2 text-sm font-bold text-gray-900">
        <ShareIcon aria-hidden="true" className="size-4 text-[#EE7115]" />
        {t("marketplace.share.title")}
      </p>
      <p className="mt-1 text-xs text-gray-500">{t("marketplace.share.text")}</p>
      <label className="mt-3 block">
        <span className="sr-only">{t("marketplace.share.linkLabel")}</span>
        <input
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
          className="w-full truncate rounded-xl border-0 bg-gray-50 px-3 py-2.5 text-xs text-gray-600 outline-none ring-1 ring-black/5"
        />
      </label>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
        <button type="button" onClick={copy} className={`${buttonClass} bg-gray-100 text-gray-700 hover:bg-gray-200`}>
          {copied ? <CheckIcon aria-hidden="true" className="size-4 text-emerald-600" /> : <LinkIcon aria-hidden="true" className="size-4" />}
          {copied ? t("marketplace.share.copied") : t("marketplace.share.copy")}
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`)}
          className={`${buttonClass} bg-[#16A34A] text-white hover:bg-[#15803d]`}
        >
          <ChatBubbleOvalLeftEllipsisIcon aria-hidden="true" className="size-4" />
          WhatsApp
        </button>
        <button
          type="button"
          onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)}
          className={`${buttonClass} bg-[#1877F2] text-white hover:bg-[#1466d4]`}
        >
          <ShareIcon aria-hidden="true" className="size-4" />
          Facebook
        </button>
      </div>
    </div>
  );
}

ShareBox.propTypes = { boutique: PropTypes.object.isRequired };
