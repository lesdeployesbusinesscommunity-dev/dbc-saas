// Import Dependencies
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  BoltIcon,
  CheckBadgeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ExclamationCircleIcon,
  HandRaisedIcon,
  LockClosedIcon,
  MegaphoneIcon,
  SparklesIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import {
  decideSwap,
  decideUrgency,
  decideVeto,
  getWaveRanking,
  listPendingUrgencies,
  listPendingVetoes,
  listSwapsToValidate,
  publishWaveRanking,
  setWaveResponsible,
  setWaveSponsor,
} from "api/tontine";
import { partsFromDetail, URGENCY_KEY_BY_TYPE } from "app/pages/Membre/Tontine/priorityData";
import { useTontineFormat } from "./format";
import { CRITERIA, urgencyPoints } from "./priorityScore";
import { CRITERION_STYLES } from "./priorityStyles";
import { reloadAdminTontine } from "./adminTontineData";

// ----------------------------------------------------------------------

const SELECT =
  "mt-1 block w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-800 outline-none focus:border-[#52A2DF] disabled:bg-gray-50 disabled:text-gray-500";

// Rôle renvoyé par le serveur -> clé des textes de l'écran.
const ROLE_KEY = { sponsor: "mentor", manager: "cm" };

const errorText = (t, error) => error?.detail ?? t(error?.message ?? "api.errors.server");

function Badge({ children, className }) {
  return <span className={clsx("rounded-full px-2 py-0.5 text-[11px] font-bold", className)}>{children}</span>;
}

function ErrorLine({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
      <ExclamationCircleIcon aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </p>
  );
}

// L'onglet "Classement" de Gestion des tontines : l'ordre de passage d'une
// vague, calculé par le SERVEUR avec le Score de Priorité DBC
// (GET /tontine/vagues/:id/classement). L'administration désigne le
// mentor-parrain (avant-dernier) et le Community Manager Local (le
// responsable, dernier), décide des urgences, des vetos et des échanges de
// rangs, puis publie le classement UNE fois : il est ensuite figé pour tout le
// cycle, et les égalités de score sont tirées au sort par le serveur.
export function PriorityRanking({ groups }) {
  const { t } = useTranslation();
  const { month, money } = useTontineFormat();
  const [groupId, setGroupId] = useState(() => (groups.find((g) => g.members.length > 0) ?? groups[0])?.id ?? "");
  const [ranking, setRanking] = useState({ status: "loading", data: null });
  const [allOpen, setAllOpen] = useState(false);
  const [openRows, setOpenRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const group = groups.find((g) => g.id === groupId) ?? groups[0] ?? null;

  const load = useCallback(() => {
    if (!group) return;
    getWaveRanking(group.id)
      .then((data) => setRanking({ status: "ready", data }))
      .catch(() => setRanking({ status: "error", data: null }));
  }, [group]);

  useEffect(() => {
    setRanking({ status: "loading", data: null });
    setError("");
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group?.id]);

  if (!group) {
    return (
      <p className="rounded-2xl border border-dashed border-black/10 bg-white/60 p-8 text-center text-sm text-gray-500">
        {t("admin.tontine.noGroups")}
      </p>
    );
  }

  const data = ranking.data;
  const published = Boolean(data?.published);
  const entries = [...(data?.ranking ?? [])].sort((a, b) => a.position - b.position);
  const monthOf = (memberId) => group.schedule.find((tour) => tour.members.some((m) => m.id === memberId))?.month ?? null;

  // Une action sur le serveur, puis on recharge le classement (et la page).
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      load();
      reloadAdminTontine().catch(() => {});
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = () => {
    if (!window.confirm(t("tontinePriority.serverRanking.publishConfirm"))) return;
    run(() => publishWaveRanking(group.id));
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <SparklesIcon aria-hidden="true" className="size-4 text-[#EE7115]" />
              {t("tontinePriority.ranking.title")}
            </h2>
            <p className="mt-1 text-xs text-gray-500">{t("tontinePriority.serverRanking.hint")}</p>
          </div>
          <label className="w-full text-xs font-semibold text-gray-600 sm:w-72">
            {t("tontinePriority.ranking.group")}
            <select value={group.id} onChange={(event) => setGroupId(event.target.value)} className={SELECT}>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {t(`simulateur.levels.${g.levelKey}.name`)} · {t("admin.tontine.group", { letter: g.letter })} ({g.members.length})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-gray-600">
            {t("tontinePriority.ranking.mentor")}
            <span className="block text-[11px] font-normal text-gray-400">{t("tontinePriority.serverRanking.mentorHint")}</span>
            <select
              value={group.sponsorMemberId ?? ""}
              disabled={published || busy}
              onChange={(event) => run(() => setWaveSponsor(group.id, event.target.value))}
              className={SELECT}
            >
              <option value="">{t("tontinePriority.ranking.nobody")}</option>
              {group.members.map((member) => (
                <option key={member.id} value={member.id} disabled={member.id === group.responsibleMemberId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-gray-600">
            {t("tontinePriority.ranking.cm")}
            <span className="block text-[11px] font-normal text-gray-400">{t("tontinePriority.serverRanking.cmHint")}</span>
            <select
              value={group.responsibleMemberId ?? ""}
              disabled={published || busy}
              onChange={(event) => run(() => setWaveResponsible(group.id, event.target.value))}
              className={SELECT}
            >
              <option value="">{t("tontinePriority.ranking.nobody")}</option>
              {group.members.map((member) => (
                <option key={member.id} value={member.id} disabled={member.id === group.sponsorMemberId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ErrorLine message={error} />
      </section>

      <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              {t("tontinePriority.ranking.tableTitle", { month: month(group.startMonth) })}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
              {published && <LockClosedIcon aria-hidden="true" className="size-3.5" />}
              {published
                ? t("tontinePriority.serverRanking.publishedOn", { date: new Date(data.publishedAt).toLocaleDateString() })
                : t("tontinePriority.serverRanking.provisional")}
            </p>
          </div>
          {!published && (
            <button
              type="button"
              onClick={handlePublish}
              disabled={busy || entries.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EE7115] px-3 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MegaphoneIcon aria-hidden="true" className="size-4" />
              {t("tontinePriority.publish.publish")}
            </button>
          )}
        </div>
        {!published && <p className="mt-3 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">{t("tontinePriority.serverRanking.howTo")}</p>}

        {ranking.status === "loading" ? (
          <div className="mt-6 flex justify-center text-gray-400">
            <ArrowPathIcon aria-hidden="true" className="size-6 animate-spin" />
          </div>
        ) : ranking.status === "error" ? (
          <ErrorLine message={t("api.errors.server")} />
        ) : (
          <>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setAllOpen((value) => !value)}
                aria-pressed={allOpen}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-200 transition-colors hover:bg-gray-50"
              >
                {allOpen ? <ChevronUpIcon aria-hidden="true" className="size-3.5" /> : <ChevronDownIcon aria-hidden="true" className="size-3.5" />}
                {t(allOpen ? "tontinePriority.ranking.hideDetail" : "tontinePriority.ranking.showDetail")}
              </button>
            </div>

            <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100">
              {entries.map((entry) => {
                const open = allOpen || openRows.includes(entry.participationId);
                const roleKey = ROLE_KEY[entry.role];
                const entryMonth = monthOf(entry.memberId);
                const parts = entry.scoreDetail ? partsFromDetail(entry.scoreDetail) : null;
                return (
                  <li key={entry.participationId} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span
                        title={t("tontinePriority.ranking.rankTitle", { rank: entry.position })}
                        className="inline-flex size-8 items-center justify-center rounded-full bg-[#EE7115]/10 text-sm font-bold text-[#EE7115]"
                      >
                        {entry.position}
                      </span>
                      <div className="min-w-[11rem] flex-1">
                        <p className="font-semibold text-gray-900">{entry.name}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {roleKey && <Badge className="bg-violet-50 text-violet-700">{t(`tontinePriority.ranking.role.${roleKey}`)}</Badge>}
                          {entry.receivedPayoutAt && (
                            <Badge className="bg-emerald-50 text-emerald-700">{t("tontinePriority.serverRanking.received")}</Badge>
                          )}
                        </div>
                      </div>
                      {entryMonth && (
                        <p className="text-xs text-gray-500">
                          {month(entryMonth)} · {money(group.payout.amount)}
                        </p>
                      )}
                      <div className="w-40 shrink-0">
                        <p className="text-right text-sm text-gray-500">
                          <span className="text-lg font-bold tabular-nums text-gray-900">{entry.score}</span> / 100
                        </p>
                        <div
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.max(0, entry.score)}
                          aria-label={t("tontinePriority.ranking.scoreOf", { name: entry.name })}
                          className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100"
                        >
                          <div className="h-full rounded-full bg-[#EE7115]" style={{ width: `${Math.min(100, Math.max(0, entry.score))}%` }} />
                        </div>
                      </div>
                      {parts && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRows((rows) =>
                              rows.includes(entry.participationId)
                                ? rows.filter((id) => id !== entry.participationId)
                                : [...rows, entry.participationId],
                            )
                          }
                          aria-expanded={open}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                        >
                          {t(open ? "tontinePriority.ranking.hideRow" : "tontinePriority.ranking.showRow")}
                          {open ? <ChevronUpIcon aria-hidden="true" className="size-3.5" /> : <ChevronDownIcon aria-hidden="true" className="size-3.5" />}
                        </button>
                      )}
                    </div>

                    {open && parts && (
                      <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                        {CRITERIA.map(({ key, max }) => {
                          const part = parts[key];
                          const Icon = CRITERION_STYLES[key].Icon;
                          return (
                            <div key={key} className="rounded-xl bg-gray-50 px-3 py-2">
                              <dt className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                                <Icon aria-hidden="true" className="size-3.5 text-gray-400" />
                                {t(`tontinePriority.criteria.${key}.short`)}
                              </dt>
                              <dd className="mt-1">
                                <span
                                  className={clsx(
                                    "inline-block rounded-md px-1.5 py-0.5 text-xs font-bold",
                                    part.points < 0 ? "bg-red-50 text-red-700" : CRITERION_STYLES[key].chip,
                                  )}
                                >
                                  {part.empty ? "—" : part.points} / {max}
                                </span>
                                {part.key && (
                                  <span className="mt-1 block text-[11px] text-gray-500">
                                    {t(`tontinePriority.rows.${key}.${part.key}.label`)}
                                  </span>
                                )}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <UrgencySection onDecided={load} />
      <VetoSection onDecided={load} />
      <SwapSection onDecided={load} />
    </div>
  );
}

// Une liste à décider, chargée depuis le serveur et rechargée après chaque décision.
function usePendingList(loader) {
  const [state, setState] = useState({ status: "loading", items: [] });
  const reload = useCallback(() => {
    loader()
      .then((items) => setState({ status: "ready", items }))
      .catch(() => setState({ status: "error", items: [] }));
  }, [loader]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload };
}

function DecisionSection({ Icon, title, hint, emptyText, list, renderItem }) {
  const { t } = useTranslation();
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
        <Icon aria-hidden="true" className="size-4 text-[#EE7115]" />
        {title}
        {list.items.length > 0 && (
          <span className="rounded-full bg-[#EE7115]/10 px-2 py-0.5 text-[11px] font-bold text-[#EE7115]">{list.items.length}</span>
        )}
      </h2>
      <p className="mt-1 text-xs text-gray-500">{hint}</p>
      {list.status === "error" ? (
        <ErrorLine message={t("api.errors.server")} />
      ) : list.items.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">{emptyText}</p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100">{list.items.map(renderItem)}</ul>
      )}
    </section>
  );
}

function DecisionButtons({ onAccept, onRefuse, acceptLabel, refuseLabel }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(errorText(t, failure));
      setBusy(false);
    }
  };
  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => act(onAccept)}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {acceptLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act(onRefuse)}
          className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {refuseLabel}
        </button>
      </div>
      <ErrorLine message={error} />
    </div>
  );
}

// Urgences déclarées (critère 1), à valider au vu du justificatif.
function UrgencySection({ onDecided }) {
  const { t } = useTranslation();
  const list = usePendingList(listPendingUrgencies);
  const done = () => {
    list.reload();
    onDecided();
  };
  return (
    <DecisionSection
      Icon={BoltIcon}
      title={t("tontinePriority.urgencyReview.title")}
      hint={t("tontinePriority.serverRanking.urgencyHint")}
      emptyText={t("tontinePriority.urgencyReview.empty")}
      list={list}
      renderItem={(urgency) => {
        const category = URGENCY_KEY_BY_TYPE[urgency.type] ?? "productive";
        return (
          <li key={urgency.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900">{urgency.memberName}</p>
              <p className="text-xs text-gray-600">
                {t("tontinePriority.urgencyReview.declared", {
                  category: t(`tontinePriority.rows.urgency.${category}.label`),
                  points: urgencyPoints(category),
                })}
              </p>
              <p className="mt-1 text-xs text-gray-500">{urgency.description}</p>
              {urgency.proofUrl ? (
                <a
                  href={urgency.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs font-semibold text-[#52A2DF] hover:underline"
                >
                  {t("tontinePriority.serverRanking.openProof")}
                </a>
              ) : (
                <p className="mt-1 text-xs text-amber-700">{t("tontinePriority.urgencyReview.noProof")}</p>
              )}
            </div>
            <DecisionButtons
              acceptLabel={t("tontinePriority.urgencyReview.validate")}
              refuseLabel={t("tontinePriority.urgencyReview.reject")}
              onAccept={async () => {
                await decideUrgency(urgency.id, "validee");
                done();
              }}
              onRefuse={async () => {
                await decideUrgency(urgency.id, "rejetee");
                done();
              }}
            />
          </li>
        );
      }}
    />
  );
}

// Vetos motivés (critère 5) : −5 points s'ils sont reconnus valides.
function VetoSection({ onDecided }) {
  const { t } = useTranslation();
  const list = usePendingList(listPendingVetoes);
  const done = () => {
    list.reload();
    onDecided();
  };
  return (
    <DecisionSection
      Icon={HandRaisedIcon}
      title={t("tontinePriority.serverRanking.vetoTitle")}
      hint={t("tontinePriority.serverRanking.vetoHint")}
      emptyText={t("tontinePriority.serverRanking.vetoEmpty")}
      list={list}
      renderItem={(veto) => (
        <li key={veto.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900">
              {t("tontinePriority.serverRanking.vetoOn", { voter: veto.voterName, candidate: veto.candidateName })}
            </p>
            <p className="mt-1 text-xs text-gray-500">{veto.reason}</p>
          </div>
          <DecisionButtons
            acceptLabel={t("tontinePriority.serverRanking.vetoValid")}
            refuseLabel={t("tontinePriority.urgencyReview.reject")}
            onAccept={async () => {
              await decideVeto(veto.id, "valide");
              done();
            }}
            onRefuse={async () => {
              await decideVeto(veto.id, "rejete");
              done();
            }}
          />
        </li>
      )}
    />
  );
}

// Échanges de rangs (règle d'or 4) : proposés par un membre, acceptés par
// l'autre ; l'administration les valide (définitif) ou les refuse.
function SwapSection({ onDecided }) {
  const { t } = useTranslation();
  const list = usePendingList(listSwapsToValidate);
  const done = () => {
    list.reload();
    onDecided();
    reloadAdminTontine().catch(() => {});
  };
  return (
    <DecisionSection
      Icon={ArrowsRightLeftIcon}
      title={t("tontinePriority.swap.title")}
      hint={t("tontinePriority.serverRanking.swapHint")}
      emptyText={t("tontinePriority.serverRanking.swapEmpty")}
      list={list}
      renderItem={(swap) => (
        <li key={swap.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="text-sm font-semibold text-gray-900">
            {swap.requesterName} <ArrowsRightLeftIcon aria-hidden="true" className="inline size-3.5 text-gray-400" /> {swap.partnerName}
          </p>
          <div className="flex items-center gap-3">
            <p className="flex items-center gap-1 text-xs text-amber-800">
              <CheckBadgeIcon aria-hidden="true" className="size-4" />
              {t("tontinePriority.swap.final")}
            </p>
            <DecisionButtons
              acceptLabel={t("tontinePriority.serverRanking.swapValidate")}
              refuseLabel={t("tontinePriority.urgencyReview.reject")}
              onAccept={async () => {
                await decideSwap(swap.id, true);
                done();
              }}
              onRefuse={async () => {
                await decideSwap(swap.id, false);
                done();
              }}
            />
          </div>
        </li>
      )}
    />
  );
}
