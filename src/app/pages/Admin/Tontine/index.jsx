// Import Dependencies
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { ArrowPathIcon, ClipboardDocumentCheckIcon, ExclamationCircleIcon, PlusIcon } from "@heroicons/react/24/solid";

// Local Imports
import { Page } from "components/shared/Page";
import { levels } from "app/pages/Simulateur/data";
import { AdminTopBar } from "../components/AdminTopBar";
import { levelNumbers } from "../Membres/mockData";
import { BeneficiariesPanel } from "./BeneficiariesPanel";
import { OpenWaveModal } from "./OpenWaveModal";
import { GroupCard } from "./GroupCard";
import { EscalationPanel } from "./EscalationPanel";
import { GroupDetailModal } from "./GroupDetailModal";
import { LateContributions } from "./LateContributions";
import { LevelAmounts } from "./LevelAmounts";
import { PriorityTab } from "./PriorityTab";
import { TontineStats } from "./TontineStats";
import { WaitingMembers } from "./WaitingMembers";
import { YearPlanning } from "./YearPlanning";
import { getGroupHealth, summarizeGroups } from "./groupUtils";
import { reloadAdminTontine, useAdminTontine } from "./adminTontineData";
import { TontineGuide } from "./guide/TontineGuide";

// ----------------------------------------------------------------------

const STATUS_FILTERS = ["all", "running", "late", "complete", "pending"];
// Ordre du parcours : aperçu, membres en attente (à placer), groupes, classement, planning, relances.
const TABS = ["overview", "waiting", "groups", "priority", "planning", "reminders"];

const normalize = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

// Page "Gestion des tontines" (/admin/tontine) : la vue d'ensemble de TOUTES
// les vagues de la plateforme, telles que le serveur les connaît (module 4,
// voir adminTontineData.js). Un niveau DBC peut avoir plusieurs vagues ; une
// vague réunit 11 membres au plus, son 1er mois revient à DBC, puis un membre
// reçoit la cagnotte chaque mois, dans l'ordre du Score de Priorité. De haut
// en bas : les chiffres du mois, qui reçoit la cagnotte, qui est en retard, la
// fiche de chaque vague, le calendrier, le classement et la liste d'attente.
// Les blocs sont rangés en onglets (l'onglet ouvert reste dans l'adresse :
// "?vue=groups"). Le suivi des cotisations a sa propre page (Cotisations.jsx).
// L'admin ne valide jamais une cotisation : elle compte dès que le paiement
// Mobile Money est confirmé. Les relances des retards tournent sur le serveur.
export default function Tontine() {
  const { t } = useTranslation();
  const { status: loadStatus, groups: allGroups, waiting: waitingByLevel } = useAdminTontine();
  const allLateEntries = summarizeGroups(allGroups).lateMembers;

  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("vue")) ? params.get("vue") : "overview";
  const setTab = (key) => setParams(key === "overview" ? {} : { vue: key }, { replace: true });

  const [activeLevel, setActiveLevel] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [openGroupId, setOpenGroupId] = useState(null);
  // "null" : fermé ; sinon le niveau proposé d'office dans le formulaire ("" = aucun).
  const [createFor, setCreateFor] = useState(null);
  // Demandes de choix des mois : formulaire d'envoi, et demande ouverte en détail.
  // Le groupe dont on demande les choix pour les mois libres ("" : un nouveau groupe).

  const levelGroups = allGroups.filter((group) => activeLevel === "all" || group.levelKey === activeLevel);

  // La recherche porte sur le niveau, le groupe et le nom de ses membres.
  const query = normalize(search.trim());
  const searchedGroups = query
    ? levelGroups.filter((group) =>
        [
          t(`simulateur.levels.${group.levelKey}.name`),
          t("admin.tontine.group", { letter: group.letter }),
          ...group.members.map((member) => member.name),
        ].some((text) => normalize(text).includes(query)),
      )
    : levelGroups;

  const statusCounts = Object.fromEntries(
    STATUS_FILTERS.map((key) => [
      key,
      searchedGroups.filter((group) => matchesStatus(group, key)).length,
    ]),
  );
  const visibleGroups = searchedGroups.filter((group) => matchesStatus(group, statusFilter));

  const stats = summarizeGroups(levelGroups);
  const waitingEntries = waitingByLevel.filter((entry) => activeLevel === "all" || entry.levelKey === activeLevel);
  const waitingCount = waitingEntries.reduce((sum, entry) => sum + entry.members.length, 0);

  const openGroup = allGroups.find((group) => group.id === openGroupId) ?? null;

  const lateEntries = summarizeGroups(searchedGroups).lateMembers;

  // La vague vient d'être ouverte sur le serveur : on recharge, puis on l'ouvre.
  const handleCreated = async (wave) => {
    setCreateFor(null);
    setActiveLevel("all");
    setStatusFilter("all");
    setSearch("");
    await reloadAdminTontine().catch(() => {});
    setOpenGroupId(wave.id);
  };

  return (
    <Page title={`Admin – ${t("admin.tontine.title")}`}>
      <div className="p-6 lg:p-8">
        <AdminTopBar
          title={t("admin.tontine.title")}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={t("admin.tontine.searchPlaceholder")}
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-stretch gap-2 rounded-2xl bg-white p-1.5 shadow-sm sm:rounded-full">
          {["all", ...levels.map((level) => level.key)].map((key) => {
            const count = key === "all" ? allGroups.length : allGroups.filter((g) => g.levelKey === key).length;
            const hasWaiting = waitingByLevel.some((entry) => entry.levelKey === key);
            if (key !== "all" && count === 0 && !hasWaiting) return null;
            const isActive = key === activeLevel;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveLevel(key)}
                aria-pressed={isActive}
                className={clsx(
                  "flex flex-col items-center justify-center rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                  isActive
                    ? "bg-[#EE7115] text-white shadow-sm"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800",
                )}
              >
                <span>
                  {key === "all" ? t("admin.tontine.allLevels") : t("admin.membres.level", { n: levelNumbers[key] })}
                </span>
                <span className={clsx("text-[10px] font-semibold", isActive ? "text-white/80" : "text-gray-400")}>
                  {t("admin.tontine.groupsCount", { count })}
                </span>
              </button>
            );
          })}
        </div>

        <nav aria-label={t("admin.tontine.quickLinks")} className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <TontineGuide voice="admin" />
          <Link
            to="/admin/tontine/cotisations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 transition-colors hover:text-[#EE7115]"
          >
            <ClipboardDocumentCheckIcon aria-hidden="true" className="size-4 text-[#EE7115]" />
            {t("admin.tontine.trackingLink")}
          </Link>
        </nav>

        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-black/10">
        <div role="tablist" aria-label={t("admin.tontine.tabs.label")} className="flex gap-1 overflow-x-auto">
          {TABS.map((key) => {
            const isActive = key === tab;
            const count =
              key === "groups"
                ? levelGroups.length
                : key === "waiting"
                    ? waitingCount
                    : key === "reminders"
                      ? allLateEntries.length
                      : 0;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                id={`tontine-tab-${key}`}
                aria-selected={isActive}
                aria-controls="tontine-tab-panel"
                onClick={() => setTab(key)}
                className={clsx(
                  "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold outline-none transition-colors focus-visible:bg-gray-50",
                  isActive
                    ? "border-[#EE7115] text-[#EE7115]"
                    : "border-transparent text-gray-500 hover:text-gray-800",
                )}
              >
                {t(`admin.tontine.tabs.${key}`)}
                {count > 0 && (
                  <span
                    className={clsx(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      isActive ? "bg-[#EE7115]/10 text-[#EE7115]" : "bg-gray-100 text-gray-500",
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 pb-2">
          <button
            type="button"
            onClick={() => setCreateFor(activeLevel === "all" ? "" : activeLevel)}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-[#EE7115] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <PlusIcon aria-hidden="true" className="size-4" />
            {t("admin.tontine.newGroup")}
          </button>
        </div>
        </div>

        <div id="tontine-tab-panel" role="tabpanel" aria-labelledby={`tontine-tab-${tab}`} className="mt-6">
          {loadStatus !== "ready" && (
            loadStatus === "error" ? (
              <p className="flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-sm font-medium text-red-700">
                <ExclamationCircleIcon aria-hidden="true" className="size-5 shrink-0" />
                {t("api.errors.server")}
              </p>
            ) : (
              <div className="flex justify-center py-10 text-gray-400">
                <ArrowPathIcon aria-hidden="true" className="size-6 animate-spin" />
              </div>
            )
          )}
          {loadStatus === "ready" && tab === "overview" && (
            <div className="space-y-6">
              <TontineStats stats={stats} waitingCount={waitingCount} waitingLevels={waitingEntries.length} />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <BeneficiariesPanel groups={searchedGroups} onOpenGroup={setOpenGroupId} />
                </div>
                <LateContributions entries={lateEntries} onOpenGroup={setOpenGroupId} />
              </div>
              <LevelAmounts groups={allGroups} activeLevel={activeLevel} onSelect={setActiveLevel} />
            </div>
          )}

          {loadStatus === "ready" && tab === "groups" && (
            <section>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("admin.tontine.filters.label")}>
                {STATUS_FILTERS.map((key) => {
                  const isActive = key === statusFilter;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      aria-pressed={isActive}
                      className={clsx(
                        "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                        isActive ? "bg-gray-900 text-white" : "bg-white text-gray-600 shadow-sm hover:bg-gray-50",
                      )}
                    >
                      {t(`admin.tontine.filters.${key}`)} · {statusCounts[key]}
                    </button>
                  );
                })}
              </div>

              {visibleGroups.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-black/10 bg-white/60 p-8 text-center text-sm text-gray-500">
                  {t("admin.tontine.noGroups")}
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {visibleGroups.map((group) => (
                    <GroupCard key={group.id} group={group} onOpen={setOpenGroupId} />
                  ))}
                </div>
              )}
            </section>
          )}

          {loadStatus === "ready" && tab === "planning" && <YearPlanning groups={searchedGroups} allGroups={allGroups} onOpenGroup={setOpenGroupId} />}

          {loadStatus === "ready" && tab === "priority" && <PriorityTab groups={allGroups} />}

          {loadStatus === "ready" && tab === "reminders" && <EscalationPanel lateEntries={allLateEntries} groups={allGroups} />}

          {loadStatus === "ready" && tab === "waiting" && (
            <WaitingMembers
              entries={waitingEntries}
              openGroups={[]}
              onCreateGroup={setCreateFor}
              onOpenGroup={setOpenGroupId}
            />
          )}
        </div>
      </div>

      <GroupDetailModal group={openGroup} waiting={[]} onClose={() => setOpenGroupId(null)} onPlace={() => {}} />

      {createFor !== null && (
        <OpenWaveModal
          waitingByLevel={waitingByLevel}
          initialLevelKey={createFor}
          onClose={() => setCreateFor(null)}
          onCreated={handleCreated}
        />
      )}
    </Page>
  );
}

function matchesStatus(group, key) {
  if (key === "all") return true;
  if (key === "late") return getGroupHealth(group) === "late";
  return group.status === key;
}
