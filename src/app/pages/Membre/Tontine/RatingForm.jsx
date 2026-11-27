// Import Dependencies
import { useState } from "react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { ClockIcon, HandThumbUpIcon } from "@heroicons/react/24/solid";

// Local Imports
import { rateGodchild } from "api/tontine";
import { useTontineFormat } from "app/pages/Admin/Tontine/format";
import { RATING_ASPECTS, RATING_HOURS, averageOf } from "app/pages/Admin/Tontine/priorityScore";
import { useMyRatingRequests } from "./priorityData";

// ----------------------------------------------------------------------

const SCALE = Array.from({ length: 11 }, (_, i) => i);

function RatingCard({ request, onRated }) {
  const { t } = useTranslation();
  const { day } = useTontineFormat();
  const [aspects, setAspects] = useState({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const average = averageOf(aspects);
  const hoursLeft = Math.max(1, Math.ceil((new Date(request.dueAt).getTime() - Date.now()) / 3600000));
  const due = dayjs(request.dueAt);

  const submit = async (event) => {
    event.preventDefault();
    if (average == null || sending) return;
    setSending(true);
    setError("");
    try {
      await rateGodchild(request.id, aspects);
      onRated();
    } catch (failure) {
      setError(failure.detail ?? t(failure.message ?? "api.errors.server"));
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <HandThumbUpIcon aria-hidden="true" className="size-5 text-emerald-600" />
            {t("tontinePriority.rating.title", { name: request.memberName })}
          </h3>
          <p className="mt-1 max-w-xl text-xs text-gray-500">{t("tontinePriority.rating.intro")}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
          <ClockIcon aria-hidden="true" className="size-3.5" />
          {t("tontinePriority.rating.left", { hours: hoursLeft, date: `${day(due)} ${due.format("HH:mm")}` })}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {RATING_ASPECTS.map((aspect) => (
          <fieldset key={aspect}>
            <legend className="text-sm font-semibold text-gray-800">{t(`tontinePriority.rating.aspects.${aspect}.label`)}</legend>
            <p className="text-xs text-gray-500">{t(`tontinePriority.rating.aspects.${aspect}.hint`)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SCALE.map((value) => (
                <label key={value} className="relative">
                  <input
                    type="radio"
                    name={`${request.id}-${aspect}`}
                    value={value}
                    checked={aspects[aspect] === value}
                    onChange={() => setAspects((current) => ({ ...current, [aspect]: value }))}
                    className="peer sr-only"
                  />
                  <span
                    className={clsx(
                      "flex size-9 cursor-pointer items-center justify-center rounded-lg border text-sm font-bold tabular-nums transition-colors",
                      "border-gray-200 text-gray-600 hover:bg-gray-50 peer-checked:border-[#EE7115] peer-checked:bg-[#EE7115] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#52A2DF]",
                    )}
                  >
                    {value}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gray-50 p-4">
        <p className="text-sm text-gray-700">
          {average == null
            ? t("tontinePriority.rating.incomplete")
            : t("tontinePriority.rating.average", { average: String(average).replace(".", ","), points: Math.round(average) })}
        </p>
        <button
          type="submit"
          disabled={average == null || sending}
          className="rounded-lg bg-[#EE7115] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("tontinePriority.rating.submit")}
        </button>
      </div>
    </form>
  );
}

// « Notes à donner » : les filleuls que je dois noter en tant que mentor-parrain.
// Le serveur crée chaque demande d'office dès que mon filleul est dans une vague
// (GET /tontine/notes-parrain) ; j'ai 72 h pour la remplir, avec des rappels
// automatiques. La moyenne des quatre notes donne les points du critère
// « Recommandation » de mon filleul.
export function RatingRequests() {
  const { t } = useTranslation();
  const { status, data, reload } = useMyRatingRequests();
  if (status !== "ready") return null;
  const pending = data
    .filter((request) => request.status === "pending")
    .sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)));
  if (pending.length === 0) return null;

  return (
    <div className="mb-4 space-y-3">
      <p className="text-sm font-bold text-gray-900">
        {t("tontinePriority.rating.sectionTitle", { count: pending.length, hours: RATING_HOURS })}
      </p>
      {pending.map((request) => (
        <RatingCard key={request.id} request={request} onRated={reload} />
      ))}
    </div>
  );
}
