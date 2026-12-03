// Import Dependencies
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";

// Local Imports
import { MarketplaceWordmark } from "./MarketplaceWordmark";

// ----------------------------------------------------------------------

// Écran d'arrivée dans le mode Marketplace : le nom du mode et la devise de
// la communauté, plein écran, pendant un court instant, puis il s'efface. Il
// marque le passage d'un espace à l'autre (on n'ouvre pas « une page », on
// change de mode). Il ne se joue qu'à l'entrée depuis le menu du profil (voir
// MarketplaceLayout) ; un clic ou une touche le ferme tout de suite, et avec
// « réduire les animations » il passe presque sans effet.
export function MarketplaceIntro({ onDone }) {
  const { t } = useTranslation();
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const fadeTimer = window.setTimeout(() => setFading(true), reduce ? 500 : 1900);
    const doneTimer = window.setTimeout(onDone, reduce ? 700 : 2500);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      role="status"
      aria-label={t("marketplace.intro.aria")}
      onClick={onDone}
      onKeyDown={onDone}
      tabIndex={0}
      className={clsx(
        "fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center gap-6 bg-gray-900 px-6 text-center transition-opacity duration-500",
        fading ? "opacity-0" : "opacity-100",
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#EE7115] via-dbc-gold to-[#EE7115]" />
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">{t("marketplace.intro.eyebrow")}</p>
      <MarketplaceWordmark size="xl" tone="light" />
      <p className="max-w-md text-base font-semibold italic text-white/80 sm:text-lg">{t("marketplace.slogan")}</p>
    </div>
  );
}
