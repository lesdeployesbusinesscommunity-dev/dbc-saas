// Import Dependencies
import { useCallback, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  BuildingStorefrontIcon,
  HomeIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  UserGroupIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { LanguageToggle } from "components/shared/LanguageToggle";
import { ProfileMenu } from "app/pages/Auth/ProfileMenu";
import { currentMember } from "app/pages/Membre/currentMember";
import { NotificationsBell } from "app/pages/Membre/components/NotificationsBell";
import { MarketplaceIntro } from "./MarketplaceIntro";
import { MarketplaceWordmark } from "./MarketplaceWordmark";

// ----------------------------------------------------------------------

// Le mode Marketplace : un espace à part entière, pas une page de l'espace
// membre. Il a son propre cadre (barre latérale, en-tête, écran d'arrivée) et
// on y entre / on en sort explicitement : l'entrée est dans le menu du profil
// (voir Auth/ProfileMenu.jsx), la sortie est le bouton « Retour à mon espace
// DBC », toujours visible. La session est celle du membre (le garde est celui
// de l'espace membre, voir router/membre.jsx) : un seul compte, une seule
// identité.
//
// « Ma boutique » (côté vendeur) est ouverte. Les autres rubriques ne sont pas
// encore construites : elles figurent dans le menu, grisées avec la mention
// « Bientôt », pour montrer l'organisation du mode sans lien mort.
const upcoming = [
  { key: "purchases", labelKey: "marketplace.nav.purchases", Icon: ShoppingBagIcon },
  { key: "offers", labelKey: "marketplace.nav.offers", Icon: WrenchScrewdriverIcon },
  { key: "network", labelKey: "marketplace.nav.network", Icon: UserGroupIcon },
];

// "alsoActive" : un autre début d'adresse qui garde la ligne active (la page
// d'une boutique reste dans « Découvrir »).
function PageLink({ to, end = false, labelKey, Icon, alsoActive }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const forced = Boolean(alsoActive) && pathname.startsWith(alsoActive);
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          "relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
          isActive || forced ? "bg-[#EE7115]/[0.1] text-[#EE7115]" : "text-gray-500 hover:bg-gray-50 hover:text-gray-800",
        )
      }
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="truncate">{t(labelKey)}</span>
    </NavLink>
  );
}

function UpcomingLinks() {
  const { t } = useTranslation();
  return (
    <ul className="space-y-1">
      {upcoming.map(({ key, labelKey, Icon }) => (
        <li
          key={key}
          aria-disabled="true"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-300"
        >
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          <span className="truncate">{t(labelKey)}</span>
          <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
            {t("marketplace.soon")}
          </span>
        </li>
      ))}
    </ul>
  );
}

function BackButton({ className, short = false }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/membre/dashboard"
      className={clsx(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors",
        className,
      )}
    >
      <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0" />
      {t(short ? "marketplace.backShort" : "marketplace.back")}
    </Link>
  );
}

function Sidebar() {
  const { t } = useTranslation();
  return (
    <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-black/5 bg-white lg:flex">
      <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#EE7115] via-dbc-gold to-[#EE7115]" />
      <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
        <div className="flex items-center gap-3 px-2">
          <img src="/logo-icon.jpg" alt="Logo DBC" className="h-11 w-auto shrink-0 object-contain" />
          <MarketplaceWordmark size="sm" />
        </div>
        <div className="mt-4 h-px w-full bg-gradient-to-r from-dbc-gold/60 via-dbc-gold/10 to-transparent" />

        <nav aria-label={t("marketplace.navLabel")} className="mt-8 flex-1 space-y-6">
          <div className="space-y-1">
            <PageLink to="/membre/marketplace" end labelKey="marketplace.nav.home" Icon={HomeIcon} />
            <PageLink
              to="/membre/marketplace/decouvrir"
              alsoActive="/membre/marketplace/boutique"
              labelKey="marketplace.nav.discover"
              Icon={MagnifyingGlassIcon}
            />
            <PageLink to="/membre/marketplace/ma-boutique" labelKey="marketplace.nav.shop" Icon={BuildingStorefrontIcon} />
            <PageLink to="/membre/marketplace/guide" labelKey="marketplace.nav.guide" Icon={BookOpenIcon} />
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 px-4 text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">
              <LockClosedIcon aria-hidden="true" className="size-3" />
              {t("marketplace.nav.upcoming")}
            </p>
            <UpcomingLinks />
          </div>
        </nav>

        <div className="mt-auto pt-4">
          <BackButton className="w-full justify-center bg-gray-50 text-gray-700 hover:bg-gray-100" />
        </div>
      </div>
    </aside>
  );
}

function Header() {
  const { t } = useTranslation();
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 pt-5 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <img src="/logo-icon.jpg" alt="Logo DBC" className="h-9 w-auto shrink-0 object-contain lg:hidden" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-dbc-gold">{t("marketplace.topbar.eyebrow")}</p>
          <div className="mt-1 lg:hidden">
            <MarketplaceWordmark size="sm" />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <BackButton short className="bg-white text-gray-700 shadow-sm ring-1 ring-black/5 hover:bg-gray-50 lg:hidden" />
        <LanguageToggle />
        <NotificationsBell />
        <ProfileMenu
          ns="membre"
          name={currentMember.name}
          subtitle={currentMember.role}
          detail={currentMember.matricule}
          photo={currentMember.photo}
          settingsTo="/membre/parametres"
        />
      </div>
    </header>
  );
}

export default function MarketplaceLayout() {
  const location = useLocation();
  // L'écran d'arrivée ne se joue qu'à l'entrée depuis le menu du profil.
  const [intro, setIntro] = useState(() => location.state?.marketplaceIntro === true);
  const closeIntro = useCallback(() => setIntro(false), []);

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#FAF7F4]">
      {intro && <MarketplaceIntro onDone={closeIntro} />}
      <Sidebar />
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto">
        <Header />
        <main className="flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
