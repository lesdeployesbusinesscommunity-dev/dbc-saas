// Import Dependencies
import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";

// ----------------------------------------------------------------------

// Compte ce qui disparaîtra avec la formation, pour que l'admin sache
// exactement ce qu'il supprime avant de confirmer.
function countContent(training) {
  const chapters = training?.objectives?.chapters ?? [];
  return {
    videos: chapters.reduce((sum, chapter) => sum + (chapter.videos?.length ?? 0), 0),
    documents:
      chapters.reduce((sum, chapter) => sum + (chapter.documents?.length ?? 0), 0) +
      (training?.coursePdf ? 1 : 0),
    quizzes:
      chapters.reduce((sum, chapter) => sum + (chapter.quizzes?.length ?? 0), 0) +
      (training?.prerequisiteQuiz ? 1 : 0),
  };
}

// Confirmation avant de supprimer une formation (DELETE /formations/:id) :
// la suppression est définitive et emporte tout le programme. "onConfirm"
// renvoie une promesse : le bouton reste désactivé pendant l'appel.
export function ConfirmDeleteTrainingModal({ training, onClose, onConfirm }) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  const open = !!training;
  const counts = countContent(training);

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onClose={deleting ? () => {} : onClose} className="relative z-[70]">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />

      <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
        <DialogPanel className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="flex gap-4 p-6">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50">
              <ExclamationTriangleIcon aria-hidden="true" className="size-6 text-red-600" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-gray-900">
                {t("admin.formation.actions.confirmDeleteHeading")}
              </DialogTitle>
              <p className="mt-2 text-sm text-gray-600">
                {t("admin.formation.actions.confirmDeleteText", {
                  name: training?.name ?? "",
                  ...counts,
                })}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                {t("admin.formation.actions.confirmDeleteMembers")}
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50 p-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-60"
            >
              {t("admin.formation.modal.cancel")}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={deleting}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {t(deleting ? "admin.formation.actions.deleting" : "admin.formation.actions.confirmDeleteButton")}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
