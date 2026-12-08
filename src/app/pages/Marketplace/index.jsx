// Import Dependencies
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import {
  BookOpenIcon,
  BuildingStorefrontIcon,
  BriefcaseIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { Page } from "components/shared/Page";
import { currentMember } from "app/pages/Membre/currentMember";
import { MarketplaceWordmark } from "./MarketplaceWordmark";

// ----------------------------------------------------------------------

// Accueil du mode Marketplace. Pour l'instant : la présentation du mode et ce
// qu'on pourra y faire, sans rubrique active (l'achat et la vente viennent à
// l'étape suivante). Les quatre cartes reprennent la vision de la place de
// marché : acheter, vendre, recommander (le réseau commercial de la DBC) et
// proposer ses services et formations.
const doors = [
  { key: "buy", Icon: ShoppingBagIcon },
  { key: "sell", Icon: BuildingStorefrontIcon },
  { key: "recommend", Icon: UserGroupIcon },
  { key: "services", Icon: BriefcaseIcon },
];

export default function MarketplaceHome() {
  const { t } = useTranslation();
  const firstName = currentMember.name.split(" ")[0];

  return (
    <Page title={t("marketplace.home.title")}>
      <section className="relative overflow-hidden rounded-3xl bg-gray-900 px-6 py-10 sm:px-10 sm:py-14">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#EE7115] via-dbc-gold to-[#EE7115]" />
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/50">
          {t("marketplace.home.welcome", { name: firstName })}
        </p>
        <MarketplaceWordmark size="lg" tone="light" className="mt-4" />
        <p className="mt-5 max-w-xl text-base font-semibold italic text-white/80">{t("marketplace.slogan")}</p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/60">{t("marketplace.home.intro")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/membre/marketplace/decouvrir"
            className="inline-flex items-center gap-2 rounded-full bg-[#EE7115] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#d9650f]"
          >
            <MagnifyingGlassIcon aria-hidden="true" className="size-4" />
            {t("marketplace.home.discoverCta")}
          </Link>
          <Link
            to="/membre/marketplace/ma-boutique"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-white/90"
          >
            <BuildingStorefrontIcon aria-hidden="true" className="size-4" />
            {t("marketplace.home.shopCta")}
          </Link>
          <Link
            to="/membre/marketplace/guide"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10"
          >
            <BookOpenIcon aria-hidden="true" className="size-4" />
            {t("marketplace.home.guideCta")}
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center gap-2">
          <SparklesIcon aria-hidden="true" className="size-5 text-[#EE7115]" />
          <h2 className="text-base font-bold text-gray-900">{t("marketplace.home.comingTitle")}</h2>
        </div>
        <p className="mt-1 text-sm text-gray-500">{t("marketplace.home.comingText")}</p>

        <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {doors.map(({ key, Icon }) => (
            <li key={key} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#EE7115]/10 text-[#EE7115]">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="mt-4 text-sm font-bold text-gray-900">{t(`marketplace.home.doors.${key}.title`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{t(`marketplace.home.doors.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
