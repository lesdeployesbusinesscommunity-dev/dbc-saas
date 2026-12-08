// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import clsx from "clsx";

// Local Imports
import { enregistrerMaBoutique } from "api/marketplace";
import { currentMember } from "app/pages/Membre/currentMember";
import { categories } from "../marketplaceData";
import { PhotoPicker } from "./PhotoPicker";

// ----------------------------------------------------------------------

const MAX_CATEGORIES = 3;

const inputClass =
  "mt-1 w-full rounded-xl border-0 bg-gray-50 px-4 py-2.5 text-sm text-gray-800 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#52A2DF]";

// Ouvrir sa boutique, ou modifier sa présentation ("boutique" fourni).
// L'adresse de la boutique (…/boutique/<nom>) est fixée à l'ouverture.
export function BoutiqueForm({ boutique, defaultWhatsapp, onSaved, onCancel }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => ({
    name: boutique?.name ?? "",
    description: boutique?.description ?? "",
    city: boutique?.city ?? currentMember.town ?? "",
    country: boutique?.country ?? currentMember.country ?? "",
    categories: boutique?.categories ?? [],
    whatsapp: boutique?.whatsapp ?? defaultWhatsapp ?? "",
    logoUrl: boutique?.logoUrl ?? null,
    coverUrl: boutique?.coverUrl ?? null,
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (value) => setForm((previous) => ({ ...previous, [field]: value }));
  const toggleCategory = (key) =>
    setForm((previous) => {
      const has = previous.categories.includes(key);
      if (!has && previous.categories.length >= MAX_CATEGORIES) return previous;
      return { ...previous, categories: has ? previous.categories.filter((item) => item !== key) : [...previous.categories, key] };
    });

  const submit = async (event) => {
    event.preventDefault();
    if (form.categories.length === 0) return setError(t("marketplace.myShop.needCategory"));
    setSaving(true);
    setError("");
    try {
      await enregistrerMaBoutique({
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        whatsapp: form.whatsapp.trim(),
      });
      await onSaved();
    } catch (err) {
      setError(err?.detail || err?.message || t("marketplace.myShop.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6">
      <h2 className="text-base font-bold text-gray-900">
        {boutique ? t("marketplace.myShop.editShop") : t("marketplace.myShop.openForm")}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.name")}</span>
          <input required minLength={2} maxLength={80} value={form.name} onChange={(e) => set("name")(e.target.value)} className={inputClass} />
          {!boutique && <span className="mt-1 block text-xs text-gray-400">{t("marketplace.myShop.fields.nameHint")}</span>}
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.description")}</span>
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={form.description}
            onChange={(e) => set("description")(e.target.value)}
            placeholder={t("marketplace.myShop.fields.descriptionHint")}
            className={clsx(inputClass, "resize-none")}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.city")}</span>
          <input required maxLength={80} value={form.city} onChange={(e) => set("city")(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.country")}</span>
          <input required maxLength={80} value={form.country} onChange={(e) => set("country")(e.target.value)} className={inputClass} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.whatsapp")}</span>
          <input
            type="tel"
            maxLength={20}
            value={form.whatsapp}
            onChange={(e) => set("whatsapp")(e.target.value)}
            placeholder="+237 6XX XX XX XX"
            className={inputClass}
          />
          <span className="mt-1 block text-xs text-gray-400">{t("marketplace.myShop.fields.whatsappHint")}</span>
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-gray-700">
          {t("marketplace.myShop.fields.categories", { max: MAX_CATEGORIES })}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.map(({ key, Icon }) => {
            const active = form.categories.includes(key);
            const full = !active && form.categories.length >= MAX_CATEGORIES;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                disabled={full}
                onClick={() => toggleCategory(key)}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
                  active ? "bg-[#EE7115] text-white" : "bg-white text-gray-600 ring-1 ring-black/10 hover:bg-gray-50",
                  full && "cursor-not-allowed opacity-40",
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {t(`marketplace.categories.${key}`)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
        <PhotoPicker label={t("marketplace.myShop.fields.logo")} value={form.logoUrl} onChange={set("logoUrl")} shape="round" />
        <PhotoPicker label={t("marketplace.myShop.fields.cover")} value={form.coverUrl} onChange={set("coverUrl")} shape="wide" />
      </div>

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-900">
            {t("marketplace.contact.cancel")}
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-[#EE7115] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f] disabled:opacity-60"
        >
          {saving ? t("marketplace.myShop.saving") : boutique ? t("marketplace.myShop.save") : t("marketplace.myShop.openButton")}
        </button>
      </div>
    </form>
  );
}

BoutiqueForm.propTypes = {
  boutique: PropTypes.object,
  defaultWhatsapp: PropTypes.string,
  onSaved: PropTypes.func.isRequired,
  onCancel: PropTypes.func,
};
