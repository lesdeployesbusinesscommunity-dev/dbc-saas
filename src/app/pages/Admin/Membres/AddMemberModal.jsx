// Import Dependencies
import { useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { InformationCircleIcon, XMarkIcon, UserPlusIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";

// Local Imports
import { levels } from "app/pages/Simulateur/data";
import { MonthPicker } from "../components/MonthPicker";
import { levelNumbers, statusOptions } from "./mockData";
import { formaterSaisieMatricule, matriculeValide } from "utils/matricule";

// ----------------------------------------------------------------------

const EMPTY_FORM = {
  // Vide à la création = matricule attribué automatiquement par le serveur.
  matricule: "",
  name: "",
  role: "",
  domain: "",
  city: "",
  country: "",
  sponsorName: "",
  sponsorMatricule: "",
  coins: 0,
  status: "attente",
  tontineStartMonth: "",
  email: "",
  whatsapp: "",
  temporaryPassword: "",
};

const INPUT =
  "mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#52A2DF] disabled:bg-gray-50 disabled:text-gray-500";

function formFromMember(member) {
  if (!member) return EMPTY_FORM;
  const { name, role, domain, city, country, sponsorName, sponsorMatricule, coins, status } = member;
  return {
    ...EMPTY_FORM,
    tontineStartMonth: member.tontineStartMonth ?? "",
    email: member.email ?? "",
    whatsapp: member.whatsapp ?? member.phone ?? "",
    matricule: member.matricule ?? "",
    name,
    role,
    domain,
    city,
    country,
    sponsorName: sponsorName ?? "",
    sponsorMatricule: sponsorMatricule ?? "",
    coins,
    status,
  };
}

// Titre de section du formulaire : découpe le formulaire en blocs courts
// (identité, niveau, activité, localisation, parrainage) pour qu'on sache
// toujours où on en est.
function FormSection({ title, children }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-gray-100 p-4">
      <legend className="px-1 text-[11px] font-bold uppercase tracking-wide text-gray-400">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

// Formulaire d'un membre, en 3 modes :
// - "add" : "Créer un membre". Le niveau est fixe ("lockLevel") ou
//   proposé ("defaultLevel", celui du dossier ouvert) mais modifiable.
// - "edit" : "Mettre à jour" depuis le menu "..." d'une ligne.
// - "view" : lecture seule (champs grisés).
//
// Le matricule : à l'ajout, l'admin peut le saisir lui-même, ou laisser le
// champ vide pour que le SERVEUR en attribue un (format DBC du cahier des
// charges). En modification, il peut le changer : le membre se connectera
// ensuite avec le nouveau. Le serveur refuse un matricule déjà attribué
// (voir utils/matricule.js pour le format accepté). Pour créer le compte, l'admin donne
// aussi le numéro WhatsApp du membre (qui sert à se connecter) et un mot de
// passe temporaire à lui transmettre.
//
// Le parrain se CHOISIT dans la liste des membres existants (nom et
// matricule se remplissent ensemble) ; il ne change plus après la création
// (c'est sa place dans l'arbre de parrainage).
// Le "mois de début de la tontine" n'est pas encore enregistré par le
// serveur (la place dans une vague est décidée par la tontine elle-même) :
// il reste facultatif.
// "Coins" n'est demandé qu'en modification : un nouveau membre démarre à 0.
//
// "initialValues" (mode "add" seulement) pré-remplit le formulaire avec des
// valeurs connues d'avance — c'est ce qu'utilise "Demandes d'inscription"
// pour reprendre les informations saisies par le candidat (voir
// Inscriptions/registrationUtils.js) ; "prefillNote" est le bandeau qui le
// dit à l'administration. Passer un objet STABLE (state/useMemo) : le
// formulaire est réinitialisé quand il change.
//
// "onSubmit" enregistre sur le serveur (voir Membres/index.jsx) ; s'il refuse
// (numéro déjà utilisé, parrain inconnu...), le formulaire reste ouvert avec
// le message.
export function AddMemberModal({
  open,
  mode = "add",
  member,
  lockLevel,
  defaultLevel,
  onClose,
  onSubmit,
  existingMembers = [],
  initialValues = null,
  prefillNote = "",
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [level, setLevel] = useState(lockLevel ?? defaultLevel ?? levels[0].key);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(member ? formFromMember(member) : { ...EMPTY_FORM, ...initialValues });
    setLevel(member?.levelKey ?? lockLevel ?? defaultLevel ?? levels[0].key);
    setSubmitError("");
  }, [open, member, lockLevel, defaultLevel, initialValues]);

  const readOnly = mode === "view";
  const title =
    mode === "add"
      ? t("admin.membres.modal.addTitle")
      : mode === "edit"
        ? t("admin.membres.modal.editTitle")
        : t("admin.membres.modal.viewTitle");

  const levelLabel = (key) =>
    t("admin.membres.levelWithName", {
      n: levelNumbers[key],
      name: t(`simulateur.levels.${key}.name`),
    });

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleLevelChange = (event) => setLevel(event.target.value);

  const handleSponsorChange = (event) => {
    const picked = existingMembers.find((entry) => entry.matricule === event.target.value);
    setForm((prev) => ({
      ...prev,
      sponsorMatricule: picked?.matricule ?? "",
      sponsorName: picked?.name ?? "",
    }));
  };

  // Un membre ne se parraine pas lui-même ; en modification, on garde
  // quand même l'ancien parrain même s'il n'est plus dans la liste.
  const sponsorOptions = existingMembers.filter((entry) => entry.matricule !== member?.matricule);
  const sponsorMissing =
    form.sponsorMatricule && !sponsorOptions.some((entry) => entry.matricule === form.sponsorMatricule);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (readOnly || saving) return;
    if (!matriculeValide(form.matricule ?? "")) {
      setSubmitError(t("admin.matricule.invalid"));
      return;
    }
    setSaving(true);
    setSubmitError("");
    try {
      await onSubmit(level, form);
    } catch (error) {
      setSubmitError(error.detail ?? t(error.message ?? "api.errors.server"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />

      <div className="fixed inset-0 flex w-screen items-start justify-center overflow-y-auto p-3 sm:p-6">
        <DialogPanel className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              {mode === "add" && (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#52A2DF]">
                  <UserPlusIcon aria-hidden="true" className="size-5" />
                </span>
              )}
              <div>
                <DialogTitle className="text-base font-bold text-gray-900">{title}</DialogTitle>
                {mode === "add" && (
                  <p className="text-xs text-gray-500">{t("admin.membres.modal.addHint")}</p>
                )}
              </div>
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

          {mode === "add" && prefillNote && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-xs font-medium text-[#2f78b0]">
              <InformationCircleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {prefillNote}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <FormSection title={t("admin.membres.modal.sections.identity")}>
              <label className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.matricule")}
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.matricule ?? ""}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, matricule: formaterSaisieMatricule(event.target.value) }))
                  }
                  placeholder={mode === "add" ? t("admin.matricule.placeholderAuto") : ""}
                  autoComplete="off"
                  className={`${INPUT} font-mono`}
                />
                {!readOnly && (
                  <span className="mt-1 block text-[11px] font-normal text-gray-400">
                    {t(mode === "add" ? "admin.matricule.hintAuto" : "admin.matricule.hintEdit")}
                  </span>
                )}
              </label>

              <label className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.fullName")}
                <input
                  type="text"
                  required
                  disabled={readOnly}
                  value={form.name}
                  onChange={updateField("name")}
                  className={INPUT}
                />
              </label>

              {mode === "add" && (
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.temporaryPassword")}
                  <input
                    type="text"
                    required
                    minLength={8}
                    autoComplete="off"
                    value={form.temporaryPassword}
                    onChange={updateField("temporaryPassword")}
                    className={INPUT}
                  />
                  <span className="mt-1 block text-[11px] font-normal text-gray-400">
                    {t("admin.membres.modal.temporaryPasswordHint")}
                  </span>
                </label>
              )}
            </FormSection>

            <FormSection title={t("admin.membres.modal.sections.levelStatus")}>
              <div>
                <p className="text-xs font-semibold text-gray-500">{t("admin.membres.modal.level")}</p>
                {lockLevel || readOnly ? (
                  <p className="mt-1.5 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    {levelLabel(level)}
                  </p>
                ) : (
                  <select value={level} onChange={handleLevelChange} className={INPUT}>
                    {levels.map((lvl) => (
                      <option key={lvl.key} value={lvl.key}>
                        {levelLabel(lvl.key)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.status")}
                <select disabled={readOnly} value={form.status} onChange={updateField("status")} className={INPUT}>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px] font-normal text-gray-400">
                  {t(`admin.membres.statusHelp.${form.status}`, { defaultValue: "" })}
                </span>
              </label>
            </FormSection>

            <FormSection title={t("admin.membres.modal.sections.tontine")}>
              <div className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.tontineStart")}
                <MonthPicker
                  disabled={readOnly}
                  value={form.tontineStartMonth}
                  onChange={(value) => setForm((prev) => ({ ...prev, tontineStartMonth: value }))}
                />
                <span className="mt-1 block text-[11px] font-normal text-gray-400">
                  {t("admin.membres.modal.tontineStartHint")}
                </span>
              </div>
            </FormSection>

            <FormSection title={t("admin.membres.modal.sections.activity")}>
              <div className={mode === "add" ? "" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.role")}
                  <input
                    type="text"
                    disabled={readOnly}
                    value={form.role}
                    onChange={updateField("role")}
                    placeholder={t("admin.membres.modal.rolePlaceholder")}
                    className={INPUT}
                  />
                </label>
                {mode !== "add" && (
                  <label className="block text-xs font-semibold text-gray-500">
                    {t("admin.membres.modal.coins")}
                    <input
                      type="number"
                      min="0"
                      disabled={readOnly}
                      value={form.coins}
                      onChange={updateField("coins")}
                      className={INPUT}
                    />
                  </label>
                )}
              </div>

              <label className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.domain")}
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.domain}
                  onChange={updateField("domain")}
                  placeholder={t("admin.membres.modal.domainPlaceholder")}
                  className={INPUT}
                />
              </label>
            </FormSection>

            <FormSection title={t("admin.membres.modal.sections.location")}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.city")}
                  <input type="text" disabled={readOnly} value={form.city} onChange={updateField("city")} className={INPUT} />
                </label>
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.country")}
                  <input type="text" disabled={readOnly} value={form.country} onChange={updateField("country")} className={INPUT} />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.email")}
                  <input
                    type="email"
                    disabled={readOnly || mode !== "add"}
                    value={form.email}
                    onChange={updateField("email")}
                    placeholder={t("admin.membres.modal.emailPlaceholder")}
                    className={INPUT}
                  />
                </label>
                <label className="block text-xs font-semibold text-gray-500">
                  {t("admin.membres.modal.whatsapp")}
                  <input
                    type="tel"
                    required={mode === "add"}
                    disabled={readOnly || mode !== "add"}
                    value={form.whatsapp}
                    onChange={updateField("whatsapp")}
                    placeholder={t("admin.membres.modal.whatsappPlaceholder")}
                    className={INPUT}
                  />
                </label>
              </div>
              <p className="text-[11px] text-gray-400">{t("admin.membres.modal.contactHint")}</p>
            </FormSection>

            <FormSection title={t("admin.membres.modal.sections.sponsorship")}>
              <label className="block text-xs font-semibold text-gray-500">
                {t("admin.membres.modal.sponsor")}
                <select
                  disabled={readOnly || mode !== "add"}
                  value={form.sponsorMatricule}
                  onChange={handleSponsorChange}
                  className={INPUT}
                >
                  <option value="">{t("admin.membres.modal.noSponsor")}</option>
                  {sponsorMissing && (
                    <option value={form.sponsorMatricule}>
                      {form.sponsorName} — {form.sponsorMatricule}
                    </option>
                  )}
                  {sponsorOptions.map((entry) => (
                    <option key={entry.matricule} value={entry.matricule}>
                      {entry.name} — {entry.matricule}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px] font-normal text-gray-400">
                  {t("admin.membres.modal.sponsorHint")}
                </span>
              </label>
            </FormSection>

            {submitError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {submitError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100"
              >
                {readOnly ? t("admin.membres.modal.close") : t("admin.membres.modal.cancel")}
              </button>
              {!readOnly && (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#EE7115] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {mode === "add" ? t("admin.membres.modal.create") : t("admin.membres.modal.save")}
                </button>
              )}
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
