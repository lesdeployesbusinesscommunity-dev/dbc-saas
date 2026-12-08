// Import Dependencies
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  BellAlertIcon,
  BookOpenIcon,
  ExclamationTriangleIcon,
  HandRaisedIcon,
  ShieldExclamationIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { FORMAL_FROM, PENALTY_BANDS, REPEAT_FROM, REPEAT_RATE, STAGES } from "app/pages/Admin/Tontine/escalation";

// ----------------------------------------------------------------------

// Classes écrites en entier pour Tailwind.
const LEVELS = {
  1: { Icon: BellAlertIcon, dot: "bg-[#52A2DF]", tint: "bg-sky-50", border: "border-sky-200", text: "text-sky-700" },
  2: { Icon: UserGroupIcon, dot: "bg-[#16A34A]", tint: "bg-green-50", border: "border-green-200", text: "text-green-700" },
  3: { Icon: HandRaisedIcon, dot: "bg-[#7C3AED]", tint: "bg-violet-50", border: "border-violet-200", text: "text-violet-700" },
  4: { Icon: ShieldExclamationIcon, dot: "bg-[#EE7115]", tint: "bg-orange-50", border: "border-orange-200", text: "text-orange-700" },
  5: { Icon: ExclamationTriangleIcon, dot: "bg-[#DC2626]", tint: "bg-red-50", border: "border-red-200", text: "text-red-700" },
};

// Le « cahier de règles » de la tontine côté membre : les 5 niveaux de relance
// en cas de retard, la grille de pénalités et ce qui se passe au-delà de J+30.
// Les bornes viennent de Admin/Tontine/escalation.js, pour rester d'accord avec
// ce que voit l'administration.
export function RelanceRules() {
  const { t } = useTranslation();
  const range = (from, to) =>
    to === null ? t("membre.tontine.rules.rangeFrom", { from }) : t("membre.tontine.rules.range", { from, to });

  return (
    <section className="mt-4 rounded-2xl border border-black/5 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#52A2DF]/10 text-[#52A2DF]">
          <BookOpenIcon aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-gray-900">{t("membre.tontine.rules.title")}</h2>
          <p className="mt-1 text-sm leading-snug text-gray-500">{t("membre.tontine.rules.intro")}</p>
        </div>
      </div>

      <ol className="relative mt-5 space-y-3">
        {STAGES.map(({ level, from, to }) => {
          const style = LEVELS[level];
          const critical = level === 5;
          return (
            <li key={level} className={clsx("rounded-xl border p-4", style.tint, style.border)}>
              <div className="flex items-start gap-3">
                <span className={clsx("flex size-9 shrink-0 items-center justify-center rounded-full text-white", style.dot)}>
                  <style.Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={clsx("text-xs font-bold uppercase tracking-wide", style.text)}>
                      {t("membre.tontine.rules.level", { level })}
                    </span>
                    <span className="text-xs font-semibold text-gray-500">{range(from, to)}</span>
                    {critical && (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        {t("membre.tontine.rules.critical")}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm font-bold text-gray-900">{t(`membre.tontine.rules.stages.${level}.title`)}</p>
                  <p className="mt-1 text-sm leading-snug text-gray-600">{t(`membre.tontine.rules.stages.${level}.body`)}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="text-sm font-bold text-red-700">
          {t("membre.tontine.rules.formalTitle", { from: FORMAL_FROM })}
        </p>
        <p className="mt-1 text-sm leading-snug text-red-700/90">{t("membre.tontine.rules.formalBody")}</p>
      </div>

      <h3 className="mt-6 text-sm font-bold text-gray-900">{t("membre.tontine.rules.penaltiesTitle")}</h3>
      <p className="mt-1 text-xs text-gray-500">{t("membre.tontine.rules.penaltiesHint")}</p>
      <ul className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-100">
        {PENALTY_BANDS.map((band) => (
          <li key={band.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
            <div className="min-w-0 flex-1 basis-48">
              <p className="text-sm font-semibold text-gray-900">{t(`membre.tontine.rules.bands.${band.key}.situation`)}</p>
              <p className="text-xs text-gray-500">{range(band.from, band.to)}</p>
            </div>
            <p className="text-sm font-bold text-gray-900">{Math.round(band.rate * 100)} %</p>
          </li>
        ))}
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-gray-50 px-4 py-3">
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-sm font-semibold text-gray-900">{t("membre.tontine.rules.bands.repeat.situation")}</p>
            <p className="text-xs text-gray-500">{t("membre.tontine.rules.repeat", { count: REPEAT_FROM })}</p>
          </div>
          <p className="text-sm font-bold text-red-600">{Math.round(REPEAT_RATE * 100)} %</p>
        </li>
      </ul>

      <p className="mt-4 text-xs leading-snug text-gray-500">{t("membre.tontine.rules.tip")}</p>
    </section>
  );
}
