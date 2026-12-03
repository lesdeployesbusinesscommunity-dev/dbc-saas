// Import Dependencies
import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  BuildingStorefrontIcon,
  CheckBadgeIcon,
  ChevronDownIcon,
  LifebuoyIcon,
  LockClosedIcon,
  ShoppingBagIcon,
  StarIcon,
  UserCircleIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { Page } from "components/shared/Page";
import { MarketplaceWordmark } from "./MarketplaceWordmark";

// ----------------------------------------------------------------------

// Guide « Comment fonctionne la Marketplace » (/membre/marketplace/guide) :
// pour comprendre le mode avant que ses rubriques n'ouvrent. Trois blocs :
// l'essentiel (un compte, deux casquettes), le pas à pas selon ce qu'on veut
// faire (acheter, vendre, recommander), les règles de confiance, puis les
// questions fréquentes. Les textes sont dans "marketplace.guide" ; les listes
// ci-dessous ne portent que les clés et les icônes.
const essentials = [
  { key: "account", Icon: UserCircleIcon },
  { key: "roles", Icon: ShoppingBagIcon },
  { key: "community", Icon: UserGroupIcon },
];

const paths = [
  { key: "buy", Icon: ShoppingBagIcon },
  { key: "sell", Icon: BuildingStorefrontIcon },
  { key: "recommend", Icon: UserGroupIcon },
];

const STEPS = [1, 2, 3, 4];

const rules = [
  { key: "verified", Icon: CheckBadgeIcon },
  { key: "reviews", Icon: StarIcon },
  { key: "payment", Icon: LockClosedIcon },
  { key: "help", Icon: LifebuoyIcon },
];

const faq = ["buyOnly", "both", "own", "who", "cost", "dbc"];

function PathTabs({ value, onChange }) {
  const { t } = useTranslation();
  return (
    <div role="tablist" aria-label={t("marketplace.guide.pathsLabel")} className="flex flex-wrap gap-2">
      {paths.map(({ key, Icon }) => {
        const active = key === value;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            id={`guide-tab-${key}`}
            aria-selected={active}
            aria-controls="guide-path-panel"
            onClick={() => onChange(key)}
            className={clsx(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              active ? "bg-[#EE7115] text-white shadow-sm" : "bg-white text-gray-600 ring-1 ring-black/5 hover:bg-gray-50",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {t(`marketplace.guide.paths.${key}.tab`)}
          </button>
        );
      })}
    </div>
  );
}

function PathSteps({ pathKey }) {
  const { t } = useTranslation();
  return (
    <div id="guide-path-panel" role="tabpanel" aria-labelledby={`guide-tab-${pathKey}`} className="mt-5">
      <p className="max-w-2xl text-sm text-gray-500">{t(`marketplace.guide.paths.${pathKey}.intro`)}</p>
      <ol className="mt-5 space-y-3">
        {STEPS.map((n) => (
          <li key={n} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EE7115] text-sm font-extrabold text-white">
              {n}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-900">{t(`marketplace.guide.paths.${pathKey}.steps.${n}.title`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                {t(`marketplace.guide.paths.${pathKey}.steps.${n}.text`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function FaqItem({ id }) {
  const { t } = useTranslation();
  return (
    <details className="group rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:px-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
        {t(`marketplace.guide.faq.${id}.q`)}
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-gray-400 transition-transform group-open:rotate-180" />
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-gray-500">{t(`marketplace.guide.faq.${id}.a`)}</p>
    </details>
  );
}

export default function MarketplaceGuide() {
  const { t } = useTranslation();
  const [path, setPath] = useState("buy");

  return (
    <Page title={t("marketplace.guide.title")}>
      <Link
        to="/membre/marketplace"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition-colors hover:text-gray-900"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
        {t("marketplace.nav.home")}
      </Link>

      <header className="mt-3 flex items-start gap-4">
        <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EE7115]/10 text-[#EE7115] sm:flex">
          <BookOpenIcon aria-hidden="true" className="size-6" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{t("marketplace.guide.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">{t("marketplace.guide.intro")}</p>
          <p className="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-dbc-gold/15 px-3 py-1.5 text-xs font-semibold text-[#8a6410]">
            <MarketplaceWordmark size="sm" />
            <span>{t("marketplace.guide.soonNote")}</span>
          </p>
        </div>
      </header>

      <section aria-labelledby="guide-essentials" className="mt-8">
        <h2 id="guide-essentials" className="text-base font-bold text-gray-900">
          {t("marketplace.guide.essentialsTitle")}
        </h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {essentials.map(({ key, Icon }) => (
            <li key={key} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#EE7115]/10 text-[#EE7115]">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-gray-900">{t(`marketplace.guide.essentials.${key}.title`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{t(`marketplace.guide.essentials.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="guide-paths" className="mt-10">
        <h2 id="guide-paths" className="text-base font-bold text-gray-900">
          {t("marketplace.guide.pathsTitle")}
        </h2>
        <div className="mt-4">
          <PathTabs value={path} onChange={setPath} />
          <PathSteps pathKey={path} />
        </div>
      </section>

      <section aria-labelledby="guide-rules" className="mt-10">
        <h2 id="guide-rules" className="text-base font-bold text-gray-900">
          {t("marketplace.guide.rulesTitle")}
        </h2>
        <p className="mt-1 text-sm text-gray-500">{t("marketplace.guide.rulesIntro")}</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {rules.map(({ key, Icon }) => (
            <li key={key} className="flex gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#52A2DF]/10 text-[#52A2DF]">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900">{t(`marketplace.guide.rules.${key}.title`)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-500">{t(`marketplace.guide.rules.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="guide-faq" className="mt-10">
        <h2 id="guide-faq" className="text-base font-bold text-gray-900">
          {t("marketplace.guide.faqTitle")}
        </h2>
        <div className="mt-4 space-y-3">
          {faq.map((id) => (
            <FaqItem key={id} id={id} />
          ))}
        </div>
      </section>
    </Page>
  );
}
