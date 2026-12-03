// Import Dependencies
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  BellAlertIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  FlagIcon,
  HandRaisedIcon,
  ShieldExclamationIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { STAGES } from "./escalation";

// ----------------------------------------------------------------------

// Un obstacle par niveau, comme les étapes d'un parcours : icône, couleur de la
// station (classes écrites en entier pour Tailwind).
const STATIONS = {
  1: { Icon: BellAlertIcon, pin: "bg-[#52A2DF]", border: "border-sky-200", tint: "bg-sky-50", text: "text-sky-700" },
  2: { Icon: UserGroupIcon, pin: "bg-[#16A34A]", border: "border-green-200", tint: "bg-green-50", text: "text-green-700" },
  3: { Icon: HandRaisedIcon, pin: "bg-[#7C3AED]", border: "border-violet-200", tint: "bg-violet-50", text: "text-violet-700" },
  4: { Icon: ShieldExclamationIcon, pin: "bg-[#EE7115]", border: "border-orange-200", tint: "bg-orange-50", text: "text-orange-700" },
  5: { Icon: ExclamationTriangleIcon, pin: "bg-[#DC2626]", border: "border-red-300", tint: "bg-red-50", text: "text-red-700" },
};

const range = (from, to, t) =>
  to === null ? t("admin.tontine.reminders.rangeFrom", { from }) : t("admin.tontine.reminders.range", { from, to });

// L'onglet "Relances" vu comme un parcours semé d'embûches : le retard franchit
// les 5 niveaux, du premier rappel au niveau critique. Chaque station montre les
// membres qui y sont et les actions déjà prises pour eux ("renderCase" dessine
// un membre : voir EscalationPanel). "rows" : un élément par membre en retard,
// avec son niveau ("stage").
export function RelanceJourney({ rows, renderCase }) {
  const { t } = useTranslation();
  const at = (level) => rows.filter((row) => row.stage === level);

  return (
    <div>
      {/* Vue d'ensemble : la route d'un coup d'œil, avec le nombre de membres à chaque étape. */}
      <ol className="flex items-stretch gap-1 overflow-x-auto pb-2" aria-label={t("admin.tontine.reminders.journey.overview")}>
        <li className="flex shrink-0 items-center gap-1">
          <span className="flex size-9 items-center justify-center rounded-full bg-gray-900 text-white" title={t("admin.tontine.reminders.journey.start")}>
            <FlagIcon aria-hidden="true" className="size-4" />
          </span>
          <span className="h-0.5 w-4 bg-gray-300" aria-hidden="true" />
        </li>
        {STAGES.map(({ level }) => {
          const style = STATIONS[level];
          const count = at(level).length;
          return (
            <li key={level} className="flex shrink-0 items-center gap-1">
              <a
                href={`#relance-niveau-${level}`}
                className={clsx(
                  "flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-bold ring-1 transition-colors hover:opacity-90",
                  style.tint,
                  style.text,
                  count > 0 ? "ring-current" : "ring-black/5",
                )}
              >
                <span className={clsx("flex size-7 items-center justify-center rounded-full text-white", style.pin)}>
                  <style.Icon aria-hidden="true" className="size-4" />
                </span>
                {t("admin.tontine.reminders.level", { level })}
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] tabular-nums">{count}</span>
              </a>
              {level < 5 && <span className="h-0.5 w-4 bg-gray-300" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      {/* La route : une station par niveau. */}
      <div className="relative mt-4 pl-12 sm:pl-16">
        <span aria-hidden="true" className="absolute bottom-6 left-[1.35rem] top-6 w-1 rounded-full bg-gradient-to-b from-[#52A2DF] via-[#EE7115] to-[#DC2626] opacity-40 sm:left-[1.85rem]" />

        <div className="mb-5 flex items-center gap-3 text-xs font-semibold text-gray-500">
          <span className="absolute left-0 flex size-11 items-center justify-center rounded-full bg-gray-900 text-white sm:left-1 sm:size-12">
            <FlagIcon aria-hidden="true" className="size-5" />
          </span>
          {t("admin.tontine.reminders.journey.start")}
        </div>

        <ol className="space-y-8">
          {STAGES.map(({ level, from, to }, index) => {
            const style = STATIONS[level];
            const members = at(level);
            const critical = level === 5;
            const next = STAGES[index + 1];
            return (
              <li key={level} id={`relance-niveau-${level}`} className="relative scroll-mt-24">
                <span
                  className={clsx(
                    "absolute -left-12 top-3 flex size-11 items-center justify-center rounded-full text-white shadow-md ring-4 ring-white sm:-left-16 sm:size-12",
                    style.pin,
                  )}
                >
                  <style.Icon aria-hidden="true" className="size-6" />
                </span>

                <article className={clsx("rounded-2xl border-2 bg-white shadow-sm", style.border)}>
                  <header className={clsx("flex flex-wrap items-start justify-between gap-3 rounded-t-xl p-4", style.tint)}>
                    <div className="min-w-0">
                      <p className={clsx("flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide", style.text)}>
                        {t("admin.tontine.reminders.level", { level })} · {range(from, to, t)}
                        {critical && (
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {t("admin.tontine.reminders.journey.critical")}
                          </span>
                        )}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-gray-900">{t(`admin.tontine.reminders.stages.${level}.title`)}</h3>
                      <p className="mt-1 max-w-2xl text-sm text-gray-600">{t(`admin.tontine.reminders.stages.${level}.body`)}</p>
                      {critical && <p className="mt-2 text-xs font-semibold text-red-700">{t("admin.tontine.reminders.journey.criticalHint")}</p>}
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-gray-700 shadow-sm">
                      {t("admin.tontine.reminders.journey.here", { count: members.length })}
                    </span>
                  </header>

                  <div className="px-4 pb-2">
                    {members.length === 0 ? (
                      <p className="flex items-center gap-2 py-4 text-sm text-gray-500">
                        <CheckCircleIcon aria-hidden="true" className="size-5 text-green-600" />
                        {t("admin.tontine.reminders.journey.empty")}
                      </p>
                    ) : (
                      <ul className="divide-y divide-gray-100">{members.map((row) => renderCase(row))}</ul>
                    )}
                  </div>
                </article>

                {next && (
                  <p className="mt-3 text-xs font-semibold text-gray-400">
                    {t("admin.tontine.reminders.journey.next", { day: to, level: next.level })}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex items-center gap-3 text-xs font-semibold text-gray-500">
          <span className="absolute left-0 flex size-11 items-center justify-center rounded-full bg-green-600 text-white sm:left-1 sm:size-12">
            <FlagIcon aria-hidden="true" className="size-5" />
          </span>
          {t("admin.tontine.reminders.journey.finish")}
        </div>
      </div>
    </div>
  );
}
