// Import Dependencies
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  AcademicCapIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { getTrainingProgress } from "./trainingsApi";

// ----------------------------------------------------------------------

// Une carte de formation — inspirée des catalogues des plateformes de
// formation en ligne les plus reconnues (Coursera, Udemy, LinkedIn
// Learning...) : affiche en haut, badge du niveau en overlay, titre,
// formateur, date de début + durée, puis une barre d'avancement en bas
// de carte (comme "Continuer" sur Coursera/LinkedIn Learning) plutôt
// qu'une simple liste de texte. La carte entière est cliquable : elle
// ouvre la fiche détaillée de la formation (objectifs + chapitres — voir
// TrainingDetailsModal.jsx). Sous la carte, une barre d'actions toujours
// visible (pas seulement au survol, pour rester utilisable sur téléphone)
// permet de modifier la fiche ou de supprimer la formation.
export function TrainingCard({ training, level, onClick, onEdit, onDelete }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("fr") ? "fr-FR" : "en-US";

  const formattedDate = new Date(training.startDate).toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Voir mockData.getTrainingProgress : calculé à partir des vidéos
  // regardées dans les chapitres dès qu'il en existe, sinon on retombe sur
  // l'ancien nombre statique "training.progress".
  const progress = getTrainingProgress(training);
  const isComplete = progress >= 100;
  // Formation créée mais encore vide : on le signale pour que l'admin
  // pense à la compléter (ou à la supprimer).
  const hasNoVideo = !(training.objectives?.chapters ?? []).some((chapter) => (chapter.videos ?? []).length > 0);
  const barColorClass = isComplete
    ? "bg-[#16A34A]"
    : progress > 0
      ? "bg-[#52A2DF]"
      : "bg-gray-300";

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md">
      <button
        type="button"
        onClick={onClick}
        title={hasNoVideo ? t("admin.formation.actions.incompleteHint") : undefined}
        className="w-full flex-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#52A2DF]"
      >
        <div className="relative h-36 w-full">
          <img src={training.poster} alt="" aria-hidden="true" className="size-full object-cover" />
          <span
            className={clsx(
              "absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold shadow-sm",
              level.borderClass,
              level.textClass,
            )}
          >
            <level.Icon aria-hidden="true" className="size-3" />
            {t(`simulateur.levels.${level.key}.name`)}
          </span>
          {isComplete && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              <CheckCircleIcon aria-hidden="true" className="size-3" />
              {t("admin.formation.completed")}
            </span>
          )}
          {hasNoVideo && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              <ExclamationCircleIcon aria-hidden="true" className="size-3" />
              {t("admin.formation.actions.incomplete")}
            </span>
          )}
        </div>
  
        <div className="p-4">
          <h3 className="line-clamp-2 text-sm font-bold text-gray-900">{training.name}</h3>
  
          <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
            <AcademicCapIcon aria-hidden="true" className="size-3.5 shrink-0 text-gray-400" />
            <span className="truncate">{training.trainer}</span>
          </div>
  
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <CalendarDaysIcon aria-hidden="true" className="size-3.5 text-gray-400" />
              {formattedDate}
            </span>
            <span className="flex items-center gap-1">
              <ClockIcon aria-hidden="true" className="size-3.5 text-gray-400" />
              {training.duration}
            </span>
          </div>
  
          <div className="mt-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500">
              <span>{t("admin.formation.progress")}</span>
              <span className={isComplete ? "text-[#16A34A]" : "text-gray-700"}>
                {progress}%
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={clsx("h-full rounded-full transition-all", barColorClass)}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </button>

      <div className="grid grid-cols-2 border-t border-gray-100">
        <button
          type="button"
          onClick={onEdit}
          title={t("admin.formation.actions.editTitle", { name: training.name })}
          className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-[#52A2DF]/10 hover:text-[#52A2DF]"
        >
          <PencilSquareIcon aria-hidden="true" className="size-4" />
          {t("admin.formation.actions.edit")}
        </button>
        <button
          type="button"
          onClick={onDelete}
          title={t("admin.formation.actions.deleteTitle", { name: training.name })}
          className="flex items-center justify-center gap-1.5 border-l border-gray-100 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <TrashIcon aria-hidden="true" className="size-4" />
          {t("admin.formation.actions.delete")}
        </button>
      </div>
    </div>
  );
}
