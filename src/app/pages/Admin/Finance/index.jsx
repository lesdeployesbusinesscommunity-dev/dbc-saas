// Import Dependencies
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  ArchiveBoxIcon,
  ArrowPathIcon,
  BanknotesIcon,
  CheckBadgeIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { Page } from "components/shared/Page";
import { formatMoney, levels } from "app/pages/Simulateur/data";
import { ComparisonTable } from "app/pages/Simulateur/ComparisonTable";
import { AdminTopBar } from "../components/AdminTopBar";
import { BankSection } from "./BankSection";
import { FinanceStatCard } from "./FinanceStatCard";
import { getFinanceForLevel, loadFinanceByLevel } from "./mockData";

// ----------------------------------------------------------------------

// Page "Gestion financière" (/admin/finance) : 4 cartes-clés + le nombre
// de membres du niveau en petite ligne à part (pas une 5e carte, pour
// garder les 4 cartes comme demandé — le nombre de membres reste visible
// juste en dessous). Ces chiffres ne sont pas fixes : ils varient selon
// le niveau actuellement sélectionné (voir mockData.js, un jeu de
// données par niveau). Le niveau se choisit directement en cliquant une
// ligne du tableau comparatif repris de "Simulateur de revenus" (côté
// visiteur) juste en dessous des cartes — voir ComparisonTable.jsx, qui
// gagne ici une prop "onSelect" optionnelle sans rien changer à son
// usage côté visiteur. Les chiffres viennent du serveur (voir mockData.js).
export default function Finance() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("fr") ? "fr-FR" : "en-US";
  const [tab, setTab] = useState("levels");
  const [selectedLevel, setSelectedLevel] = useState(levels[0]);
  const [financeByLevel, setFinanceByLevel] = useState({});
  const [loadError, setLoadError] = useState("");
  const finance = getFinanceForLevel(financeByLevel, selectedLevel.key);

  useEffect(() => {
    loadFinanceByLevel()
      .then(setFinanceByLevel)
      .catch((error) => setLoadError(error.detail ?? t(error.message ?? "api.errors.server")));
  }, [t]);

  return (
    <Page title={`Admin – ${t("admin.finance.title")}`}>
      <div className="p-6 lg:p-8">
        <AdminTopBar title={t("admin.finance.title")} />

        <div role="tablist" aria-label={t("admin.finance.title")} className="mt-6 flex flex-wrap gap-2">
          {["levels", "bank"].map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={clsx(
                "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                tab === key ? "bg-[#EE7115] text-white" : "bg-white text-gray-600 ring-1 ring-black/5 hover:text-gray-900",
              )}
            >
              {t(`admin.finance.tabs.${key}`)}
            </button>
          ))}
        </div>

        {tab === "bank" && <BankSection />}

        {tab === "levels" && (
          <>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold",
              selectedLevel.borderClass,
              selectedLevel.textClass,
              selectedLevel.bgTintClass,
            )}
          >
            <selectedLevel.Icon aria-hidden="true" className="size-3.5" />
            {t(`simulateur.levels.${selectedLevel.key}.name`)}
          </span>
          <p className="text-sm text-gray-500">{t("admin.finance.currentLevelHint")}</p>
        </div>

        {loadError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {loadError}
          </p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FinanceStatCard
            Icon={BanknotesIcon}
            color="#52A2DF"
            value={formatMoney(finance.currentPot, locale)}
            label={t("admin.finance.cards.currentPot")}
          />
          <FinanceStatCard
            Icon={ArchiveBoxIcon}
            color="#EE7115"
            value={formatMoney(finance.totalCollected, locale)}
            label={`${t("admin.finance.cards.totalCollected")} ${t("admin.finance.cards.toursCount", { count: finance.toursCompleted })}`}
          />
          <FinanceStatCard
            Icon={CheckBadgeIcon}
            color="#16A34A"
            value={`${finance.contributionsReceived}/${finance.contributionsExpected}`}
            label={t("admin.finance.cards.contributions")}
          />
          <FinanceStatCard
            Icon={ArrowPathIcon}
            color="#7C3AED"
            value={t("admin.finance.cards.cycleValue", {
              current: finance.currentTour,
              total: finance.totalTours,
            })}
            label={t("admin.finance.cards.cycle")}
          />
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-sm text-gray-500">
          <UserGroupIcon aria-hidden="true" className="size-4 text-gray-400" />
          {t("admin.finance.memberCount", { count: finance.memberCount })}
        </div>
          </>
        )}
      </div>

      {tab === "levels" && <ComparisonTable levels={levels} selectedKey={selectedLevel.key} onSelect={setSelectedLevel} />}
    </Page>
  );
}
