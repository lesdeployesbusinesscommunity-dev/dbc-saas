// Import Dependencies
import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ArrowDownTrayIcon, XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { levels } from "app/pages/Simulateur/data";
import { useTontineFormat } from "./format";
import { exportDocument } from "./planningExport";

// ----------------------------------------------------------------------

const LAYOUTS = ["perGroup", "list", "grid"];
const FORMATS = ["doc", "csv"];

// Case à cocher d'un niveau : cochée si tous ses groupes le sont, "à moitié"
// si seulement certains.
function LevelCheckbox({ checked, indeterminate, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gray-900">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 rounded border-gray-300 text-[#EE7115] focus:ring-[#EE7115]"
      />
      {label}
    </label>
  );
}

function Choice({ name, value, current, onSelect, title, hint }) {
  const active = current === value;
  return (
    <label
      className={clsx(
        "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
        active ? "border-[#EE7115] bg-[#EE7115]/[0.05]" : "border-gray-200 hover:bg-gray-50",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={active}
        onChange={() => onSelect(value)}
        className="mt-0.5 size-4 border-gray-300 text-[#EE7115] focus:ring-[#EE7115]"
      />
      <span>
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>
      </span>
    </label>
  );
}

// "Exporter les tableaux" : l'administration choisit quels groupes mettre dans
// le document (un seul, deux, tous ceux d'un niveau, ou tous), comment les
// présenter et dans quel format. "initialIds" = les groupes affichés à l'écran.
export function ExportDialog({ open, onClose, groups, initialIds }) {
  const { t, month } = useTontineFormat();
  const [selected, setSelected] = useState(() => new Set(initialIds));
  const [layout, setLayout] = useState("perGroup");
  const [format, setFormat] = useState("doc");

  // À chaque ouverture, on repart des groupes affichés à l'écran.
  useEffect(() => {
    if (open) setSelected(new Set(initialIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const byLevel = useMemo(
    () =>
      levels
        .map((level) => ({ level, groups: groups.filter((group) => group.levelKey === level.key) }))
        .filter((entry) => entry.groups.length > 0),
    [groups],
  );

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleLevel = (entry) =>
    setSelected((current) => {
      const next = new Set(current);
      const all = entry.groups.every((group) => next.has(group.id));
      entry.groups.forEach((group) => (all ? next.delete(group.id) : next.add(group.id)));
      return next;
    });

  const chosen = groups.filter((group) => selected.has(group.id));

  const submit = () => {
    if (chosen.length === 0) return;
    exportDocument({ groups: chosen, layout, format, t, month });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex w-screen items-start justify-center overflow-y-auto p-3 sm:p-6">
        <DialogPanel className="my-auto flex w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-xl sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-base font-bold text-gray-900">{t("admin.tontine.export.title")}</DialogTitle>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("admin.tontine.export.close")}
              className="flex size-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <XMarkIcon aria-hidden="true" className="size-5" />
            </button>
          </div>
          <p className="mt-2 text-sm text-gray-600">{t("admin.tontine.export.intro")}</p>

          <section className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-900">{t("admin.tontine.export.groupsTitle")}</h3>
              <div className="flex gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelected(new Set(groups.map((group) => group.id)))}
                  className="rounded-lg px-2.5 py-1 text-[#EE7115] ring-1 ring-[#EE7115]/30 hover:bg-[#EE7115]/[0.06]"
                >
                  {t("admin.tontine.export.selectAll")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="rounded-lg px-2.5 py-1 text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50"
                >
                  {t("admin.tontine.export.selectNone")}
                </button>
              </div>
            </div>

            <div className="mt-3 max-h-64 space-y-3 overflow-y-auto rounded-xl border border-gray-100 p-3">
              {byLevel.map((entry) => {
                const count = entry.groups.filter((group) => selected.has(group.id)).length;
                return (
                  <div key={entry.level.key}>
                    <div className="flex items-center justify-between gap-2">
                      <LevelCheckbox
                        checked={count === entry.groups.length}
                        indeterminate={count > 0 && count < entry.groups.length}
                        onChange={() => toggleLevel(entry)}
                        label={t(`simulateur.levels.${entry.level.key}.name`)}
                      />
                      <span className="text-xs text-gray-400">{count}/{entry.groups.length}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 pl-6">
                      {entry.groups.map((group) => (
                        <label key={group.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={selected.has(group.id)}
                            onChange={() => toggle(group.id)}
                            className="size-4 rounded border-gray-300 text-[#EE7115] focus:ring-[#EE7115]"
                          />
                          {t("admin.tontine.group", { letter: group.letter })}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
              {byLevel.length === 0 && <p className="py-4 text-center text-sm text-gray-500">{t("admin.tontine.export.noGroups")}</p>}
            </div>
            <p className="mt-2 text-xs font-semibold text-gray-600">{t("admin.tontine.export.selectedCount", { count: chosen.length })}</p>
          </section>

          <section className="mt-5">
            <h3 className="text-sm font-bold text-gray-900">{t("admin.tontine.export.layoutTitle")}</h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LAYOUTS.map((key) => (
                <Choice
                  key={key}
                  name="export-layout"
                  value={key}
                  current={layout}
                  onSelect={setLayout}
                  title={t(`admin.tontine.export.layouts.${key}.title`)}
                  hint={t(`admin.tontine.export.layouts.${key}.hint`)}
                />
              ))}
            </div>
          </section>

          <section className="mt-5">
            <h3 className="text-sm font-bold text-gray-900">{t("admin.tontine.export.formatTitle")}</h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FORMATS.map((key) => (
                <Choice
                  key={key}
                  name="export-format"
                  value={key}
                  current={format}
                  onSelect={setFormat}
                  title={t(`admin.tontine.export.formats.${key}.title`)}
                  hint={t(`admin.tontine.export.formats.${key}.hint`)}
                />
              ))}
            </div>
          </section>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50"
            >
              {t("admin.tontine.export.cancel")}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={chosen.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#EE7115] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDownTrayIcon aria-hidden="true" className="size-4" />
              {t("admin.tontine.export.submit")}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
