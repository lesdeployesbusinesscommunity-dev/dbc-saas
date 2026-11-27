// Import Dependencies
import { useMemo, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ExclamationCircleIcon, PlusIcon, XMarkIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";

// Local Imports
import { createWave } from "api/tontine";
import { levels } from "app/pages/Simulateur/data";
import { LEVEL_CODE_BY_KEY } from "utils/levelCodes";
import { listMembers, useMembersStore } from "../Membres/membersStore";

// ----------------------------------------------------------------------

const SELECT =
  "mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#52A2DF]";

// "Ouvrir une vague" (POST /tontine/vagues) : l'administration choisit le
// niveau et, si elle veut, le responsable de la vague. Le serveur y affecte
// d'office les membres de la liste d'attente de ce niveau (11 au plus, par
// ordre d'inscription) ; le 1er mois revient à DBC, puis l'ordre de passage
// suit le Score de Priorité. "onCreated" reçoit la vague créée.
export function OpenWaveModal({ initialLevelKey, waitingByLevel, onClose, onCreated }) {
  const { t } = useTranslation();
  const membersSnapshot = useMembersStore();
  const [levelKey, setLevelKey] = useState(initialLevelKey || levels[0].key);
  const [responsibleId, setResponsibleId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const waitingCount = waitingByLevel.find((entry) => entry.levelKey === levelKey)?.members.length ?? 0;
  const candidates = useMemo(
    () =>
      listMembers(membersSnapshot)
        .filter((member) => member.levelKey === levelKey && member.status === "actif")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [membersSnapshot, levelKey],
  );

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const wave = await createWave({
        levelCode: LEVEL_CODE_BY_KEY[levelKey] ?? levelKey,
        responsibleMemberId: responsibleId || undefined,
      });
      onCreated(wave);
    } catch (failure) {
      setError(failure.detail ?? t(failure.message ?? "api.errors.server"));
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex w-screen items-start justify-center overflow-y-auto p-3 sm:p-6">
        <DialogPanel className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-base font-bold text-gray-900">{t("admin.tontine.openWave.title")}</DialogTitle>
              <p className="mt-1 text-xs text-gray-500">{t("admin.tontine.openWave.intro")}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("admin.membres.modal.close")}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <XMarkIcon aria-hidden="true" className="size-5" />
            </button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-gray-600">
              {t("admin.tontine.openWave.level")}
              <select
                value={levelKey}
                onChange={(event) => {
                  setLevelKey(event.target.value);
                  setResponsibleId("");
                }}
                className={SELECT}
              >
                {levels.map((level) => (
                  <option key={level.key} value={level.key}>
                    {t(`simulateur.levels.${level.key}.name`)}
                  </option>
                ))}
              </select>
            </label>

            <p className="rounded-xl bg-sky-50 px-3 py-2.5 text-xs text-sky-900">
              {t("admin.tontine.openWave.waiting", { count: waitingCount })}
            </p>

            <label className="block text-xs font-semibold text-gray-600">
              {t("admin.tontine.openWave.responsible")}
              <span className="block text-[11px] font-normal text-gray-400">{t("admin.tontine.openWave.responsibleHint")}</span>
              <select value={responsibleId} onChange={(event) => setResponsibleId(event.target.value)} className={SELECT}>
                <option value="">{t("tontinePriority.ranking.nobody")}</option>
                {candidates.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {member.matricule}
                  </option>
                ))}
              </select>
            </label>

            {error && (
              <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                <ExclamationCircleIcon aria-hidden="true" className="size-4 shrink-0" />
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100"
              >
                {t("admin.membres.modal.cancel")}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EE7115] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <PlusIcon aria-hidden="true" className="size-4" />
                {t("admin.tontine.openWave.submit")}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
