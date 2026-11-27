// Import Dependencies
import { useMemo, useState } from "react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  ArrowPathIcon,
  BoltIcon,
  CheckBadgeIcon,
  ClockIcon,
  ExclamationCircleIcon,
  MapIcon,
  ScaleIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { levels } from "app/pages/Simulateur/data";
import { useTontineFormat } from "app/pages/Admin/Tontine/format";
import { PriorityRoadmap } from "app/pages/Admin/Tontine/PriorityRoadmap";
import { CRITERION_STYLES } from "app/pages/Admin/Tontine/priorityStyles";
import { CRITERIA, URGENCY_REVIEW_HOURS } from "app/pages/Admin/Tontine/priorityScore";
import { useMemberData } from "../memberStore";
import { useMemberLevel } from "../context/MemberLevelContext";
import { getTontineCycle } from "./tontineData";
import { URGENCY_KEY_BY_TYPE, URGENCY_STATUS, partsFromDetail, useMyPriority } from "./priorityData";
import { RatingRequests } from "./RatingForm";
import { UrgencyDeclareModal } from "./UrgencyDeclareModal";

// ----------------------------------------------------------------------

const TABS = ["score", "roadmap"];
const VISIBLE_RANKS = 6;

// Rôle renvoyé par le serveur -> clé des textes de l'écran.
const ROLE_KEY = { sponsor: "mentor", manager: "cm" };

// "Mon ordre de passage" sur la page Ma Tontine : c'est la plateforme qui décide
// dans quel ordre la vague reçoit la cagnotte, avec le Score de Priorité DBC.
// Deux vues : « Mon score » (ma note sur 100, mon rang, ce qui me rapporte des
// points et ce que je peux faire pour en gagner, le classement de la vague une
// fois publié) et « Comment ça marche » (la feuille de route complète).
// Tout vient du serveur (GET /tontine/ma-tontine/classement, voir
// priorityData.js) : l'écran n'invente et ne recalcule aucun point.
export function PrioritySection() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("score");

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <ScaleIcon aria-hidden="true" className="size-5 text-[#EE7115]" />
          {t("tontinePriority.member.title")}
        </h2>
        <div role="tablist" aria-label={t("tontinePriority.member.tabs.label")} className="flex gap-1 rounded-full bg-white p-1 shadow-sm">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                tab === key ? "bg-[#EE7115] text-white shadow-sm" : "text-gray-500 hover:bg-gray-50 hover:text-gray-800",
              )}
            >
              {key === "roadmap" && <MapIcon aria-hidden="true" className="size-3.5" />}
              {t(`tontinePriority.member.tabs.${key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <RatingRequests />
        {tab === "score" ? <MyScore onRoadmap={() => setTab("roadmap")} /> : <PriorityRoadmap />}
      </div>
    </section>
  );
}

function MyScore({ onRoadmap }) {
  const { t } = useTranslation();
  const { month, money, day } = useTontineFormat();
  const { activeLevelKey } = useMemberLevel();
  useMemberData(); // le calendrier de la vague (mois de passage) vient de memberStore.js
  const { status, data, reload } = useMyPriority(activeLevelKey);
  const [declaring, setDeclaring] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // Le mois où chaque membre reçoit la cagnotte, d'après le calendrier de la vague.
  const cycle = getTontineCycle(activeLevelKey);
  const monthOf = (memberId) => cycle.find((tour) => tour.memberIds.includes(memberId))?.month ?? null;

  const ranking = useMemo(() => [...(data?.ranking ?? [])].sort((a, b) => a.position - b.position), [data]);

  if (status === "loading") {
    return (
      <div className="flex justify-center rounded-3xl border border-black/5 bg-white p-8 text-gray-400 shadow-sm">
        <ArrowPathIcon aria-hidden="true" className="size-6 animate-spin" />
      </div>
    );
  }
  if (status === "error") {
    return (
      <p className="flex items-center gap-2 rounded-3xl border border-black/5 bg-white p-8 text-sm text-red-700 shadow-sm">
        <ExclamationCircleIcon aria-hidden="true" className="size-5 shrink-0" />
        {t("api.errors.server")}
      </p>
    );
  }

  const me = ranking.find((entry) => entry.isMe) ?? null;
  if (status === "none" || !me || !me.scoreDetail) {
    return (
      <p className="rounded-3xl border border-black/5 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
        {t("tontinePriority.member.noGroup")}
      </p>
    );
  }

  const level = levels.find((l) => l.key === activeLevelKey);
  const parts = partsFromDetail(me.scoreDetail, data.mySponsorRating);
  const myMonth = monthOf(me.memberId);
  const roleKey = ROLE_KEY[me.role];
  const urgency = data.myUrgency
    ? {
        status: URGENCY_STATUS[data.myUrgency.status] ?? "pending",
        category: URGENCY_KEY_BY_TYPE[data.myUrgency.type] ?? "productive",
        description: data.myUrgency.description,
      }
    : null;
  const shown = showAll ? ranking : ranking.slice(0, VISIBLE_RANKS);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#52A2DF] to-[#3d6fb0] p-6 text-white sm:p-8">
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">{t("tontinePriority.member.myScore")}</p>
            <p className="mt-2 text-5xl font-extrabold tabular-nums">
              {me.scoreDetail.total}
              <span className="text-xl font-bold text-white/70"> / 100</span>
            </p>
          </div>
          <div className="text-sm text-white/90">
            <p className="text-lg font-bold text-white">{t("tontinePriority.member.rank", { rank: me.position, total: ranking.length })}</p>
            {myMonth && (
              <p className="mt-1">
                {t("tontinePriority.member.expected", { month: month(myMonth), amount: money(level?.cagnotte ?? 0) })}
              </p>
            )}
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              {data.published ? (
                <>
                  <CheckBadgeIcon aria-hidden="true" className="size-4" />
                  {t("tontinePriority.member.published", { date: day(dayjs(data.publishedAt)) })}
                </>
              ) : (
                <>
                  <ClockIcon aria-hidden="true" className="size-4" />
                  {t("tontinePriority.member.provisional")}
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {roleKey && (
        <p className="rounded-2xl bg-violet-50 p-4 text-sm text-violet-900">{t(`tontinePriority.member.role.${roleKey}`)}</p>
      )}

      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {CRITERIA.map(({ key, max }) => {
          const part = parts[key];
          const style = CRITERION_STYLES[key];
          const { Icon } = style;
          const width = Math.max(0, Math.min(100, (part.points / max) * 100));
          return (
            <li key={key} className="rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className={clsx("flex size-9 shrink-0 items-center justify-center rounded-xl", style.chip)}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900">{t(`tontinePriority.criteria.${key}.name`)}</p>
                  <p className="truncate text-xs text-gray-500">
                    {part.empty || !part.key ? t("tontinePriority.member.notYet") : t(`tontinePriority.rows.${key}.${part.key}.label`)}
                  </p>
                </div>
                <p className={clsx("text-lg font-extrabold tabular-nums", part.points < 0 ? "text-red-600" : "text-gray-900")}>
                  {part.empty ? "—" : part.points}
                  <span className="text-xs font-semibold text-gray-400"> / {max}</span>
                </p>
              </div>
              <div
                role="progressbar"
                aria-valuenow={Math.max(0, part.points)}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-label={t(`tontinePriority.criteria.${key}.name`)}
                className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100"
              >
                <div className={clsx("h-full rounded-full", style.bar)} style={{ width: `${width}%` }} />
              </div>
              <p className="mt-3 text-xs text-gray-500">{t(`tontinePriority.member.tips.${key}`)}</p>
              {key === "urgency" && !data.published && (
                <UrgencyState declaration={urgency} onDeclare={() => setDeclaring(true)} />
              )}
              {key === "recommendation" && <MyRatingState rating={data.mySponsorRating} />}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={onRoadmap}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EE7115] hover:underline"
      >
        <MapIcon aria-hidden="true" className="size-4" />
        {t("tontinePriority.member.seeRoadmap")}
      </button>

      <div className="rounded-3xl border border-black/5 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-sm font-bold text-gray-900">{t("tontinePriority.member.groupRanking")}</h3>
        {data.published ? (
          <>
            <ol className="mt-3 divide-y divide-gray-100">
              {shown.map((entry) => {
                const entryMonth = monthOf(entry.memberId);
                return (
                  <li
                    key={entry.participationId}
                    className={clsx(
                      "flex items-center gap-3 py-2.5 text-sm",
                      entry.isMe && "-mx-2 rounded-xl bg-[#EE7115]/5 px-2",
                    )}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                      {entry.position}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-gray-800">{entry.name}</span>
                    {entryMonth && <span className="hidden text-xs text-gray-500 sm:inline">{month(entryMonth)}</span>}
                    <span className="w-10 text-right font-bold tabular-nums text-gray-900">{entry.score}</span>
                  </li>
                );
              })}
            </ol>
            {ranking.length > VISIBLE_RANKS && (
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                className="mt-3 text-xs font-semibold text-[#EE7115] hover:underline"
              >
                {showAll ? t("tontinePriority.member.showLess") : t("tontinePriority.member.showAll", { count: ranking.length - VISIBLE_RANKS })}
              </button>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm text-gray-500">{t("tontinePriority.member.notPublished")}</p>
        )}
      </div>

      {declaring && (
        <UrgencyDeclareModal
          initial={urgency}
          levelKey={activeLevelKey}
          onClose={() => setDeclaring(false)}
          onDeclared={reload}
        />
      )}
    </div>
  );
}

// L'état de ma déclaration d'urgence, et le bouton pour la faire ou la refaire.
// Le serveur n'accepte une déclaration qu'avant la publication du classement.
function UrgencyState({ declaration, onDeclare }) {
  const { t } = useTranslation();
  const status = declaration?.status ?? "none";
  const Icon = status === "validated" ? CheckBadgeIcon : status === "rejected" ? XCircleIcon : status === "pending" ? ClockIcon : BoltIcon;
  const tone =
    status === "validated"
      ? "bg-green-50 text-green-800"
      : status === "rejected"
        ? "bg-red-50 text-red-800"
        : status === "pending"
          ? "bg-amber-50 text-amber-900"
          : "bg-gray-50 text-gray-700";

  return (
    <div className={clsx("mt-3 rounded-2xl p-3 text-xs", tone)}>
      <p className="flex items-start gap-2 font-semibold">
        <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>{t(`tontinePriority.member.urgencyState.${status}`, { hours: URGENCY_REVIEW_HOURS })}</span>
      </p>
      {status !== "validated" && status !== "pending" && (
        <button
          type="button"
          onClick={onDeclare}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#EE7115] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          <BoltIcon aria-hidden="true" className="size-3.5" />
          {t(status === "none" ? "tontinePriority.member.declare" : "tontinePriority.member.redeclare")}
        </button>
      )}
    </div>
  );
}

// Où en est la note de mon mentor-parrain (renvoyée par le serveur).
function MyRatingState({ rating }) {
  const { t } = useTranslation();
  const { day } = useTontineFormat();
  if (!rating) return null;
  const state = { pending: "pending", rated: "done", expired: "expired" }[rating.status] ?? "pending";
  const due = dayjs(rating.dueAt);
  const tone =
    state === "done" ? "bg-green-50 text-green-800" : state === "pending" ? "bg-amber-50 text-amber-900" : "bg-gray-50 text-gray-700";
  return (
    <p className={clsx("mt-3 rounded-2xl p-3 text-xs font-semibold", tone)}>
      {t(`tontinePriority.member.ratingState.${state}`, {
        name: rating.sponsorName,
        date: `${day(due)} ${due.format("HH:mm")}`,
        average: String(rating.average ?? "").replace(".", ","),
      })}
    </p>
  );
}
