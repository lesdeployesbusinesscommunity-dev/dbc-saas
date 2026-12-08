// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { ajouterArticle, modifierArticle } from "api/marketplace";
import { formatMoney } from "app/pages/Simulateur/data";
import { categories, finalPrice } from "../marketplaceData";
import { PhotoPicker } from "./PhotoPicker";

// ----------------------------------------------------------------------

const inputClass =
  "mt-1 w-full rounded-xl border-0 bg-gray-50 px-4 py-2.5 text-sm text-gray-800 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#52A2DF]";

const toForm = (article) => ({
  name: article.name ?? "",
  text: article.text ?? "",
  category: article.category ?? categories[0].key,
  price: article.price ?? "",
  promo: article.promo ?? 0,
  // Pas de stock = service ou formation (quantité illimitée).
  unlimited: article.id ? article.stock === null : false,
  stock: article.stock ?? "",
  photoUrl: article.photoUrl ?? null,
  visible: article.visible ?? true,
});

function ArticleDialog({ article, onClose, onSaved }) {
  const { t } = useTranslation();
  const editing = Boolean(article.id);
  const [form, setForm] = useState(() => toForm(article));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (field) => (value) => setForm((previous) => ({ ...previous, [field]: value }));

  const price = Number.parseInt(form.price, 10);
  const promo = Number.parseInt(form.promo, 10) || 0;

  const submit = async (event) => {
    event.preventDefault();
    if (!Number.isInteger(price) || price < 0) return setError(t("marketplace.myShop.fields.priceInvalid"));
    const stock = form.unlimited ? null : Number.parseInt(form.stock, 10);
    if (!form.unlimited && (!Number.isInteger(stock) || stock < 0)) return setError(t("marketplace.myShop.fields.stockInvalid"));
    const body = {
      name: form.name.trim(),
      text: form.text.trim(),
      category: form.category,
      price,
      promo,
      stock,
      photoUrl: form.photoUrl,
      visible: form.visible,
    };
    setSaving(true);
    setError("");
    try {
      if (editing) await modifierArticle(article.id, body);
      else await ajouterArticle(body);
      await onSaved(!editing);
    } catch (err) {
      setError(err?.detail || err?.message || t("marketplace.myShop.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} className="relative z-[60]">
      <div aria-hidden="true" className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-end justify-center overflow-y-auto sm:items-center sm:p-6">
        <DialogPanel className="relative w-full max-w-xl rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("marketplace.close")}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-gray-400 hover:text-gray-900"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
          </button>
          <form onSubmit={submit} className="space-y-4">
            <DialogTitle className="pr-8 text-base font-bold text-gray-900">
              {editing ? t("marketplace.myShop.editArticle") : t("marketplace.myShop.addArticle")}
            </DialogTitle>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.articleName")}</span>
              <input required minLength={2} maxLength={120} value={form.name} onChange={(e) => set("name")(e.target.value)} className={inputClass} />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.category")}</span>
              <select value={form.category} onChange={(e) => set("category")(e.target.value)} className={inputClass}>
                {categories.map(({ key }) => (
                  <option key={key} value={key}>
                    {t(`marketplace.categories.${key}`)}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.price")}</span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={form.price}
                  onChange={(e) => set("price")(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.promo")}</span>
                <input
                  type="number"
                  min={0}
                  max={90}
                  step={1}
                  inputMode="numeric"
                  value={form.promo}
                  onChange={(e) => set("promo")(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            {Number.isInteger(price) && promo > 0 && (
              <p className="-mt-2 text-xs font-semibold text-[#EE7115]">
                {t("marketplace.myShop.fields.finalPrice", { price: formatMoney(finalPrice({ price, promo })) })}
              </p>
            )}

            <div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.unlimited}
                  onChange={(e) => set("unlimited")(e.target.checked)}
                  className="size-4 rounded border-gray-300 text-[#EE7115] focus:ring-[#EE7115]"
                />
                {t("marketplace.myShop.fields.unlimited")}
              </label>
              {!form.unlimited && (
                <label className="mt-2 block">
                  <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.stock")}</span>
                  <input
                    required
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={form.stock}
                    onChange={(e) => set("stock")(e.target.value)}
                    className={clsx(inputClass, "sm:w-40")}
                  />
                </label>
              )}
            </div>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">{t("marketplace.myShop.fields.articleText")}</span>
              <textarea rows={3} maxLength={2000} value={form.text} onChange={(e) => set("text")(e.target.value)} className={clsx(inputClass, "resize-none")} />
            </label>

            <PhotoPicker label={t("marketplace.myShop.fields.photo")} value={form.photoUrl} onChange={set("photoUrl")} />

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) => set("visible")(e.target.checked)}
                className="size-4 rounded border-gray-300 text-[#EE7115] focus:ring-[#EE7115]"
              />
              {t("marketplace.myShop.fields.visible")}
            </label>

            {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-900">
                {t("marketplace.contact.cancel")}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#EE7115] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d9650f] disabled:opacity-60"
              >
                {saving ? t("marketplace.myShop.saving") : t("marketplace.myShop.save")}
              </button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}

// "article" : null = fermé ; {} = nouvel article ; un article = modification.
export function ArticleForm({ article, onClose, onSaved }) {
  if (!article) return null;
  return <ArticleDialog key={article.id ?? "new"} article={article} onClose={onClose} onSaved={onSaved} />;
}

ArticleDialog.propTypes = { article: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired, onSaved: PropTypes.func.isRequired };
ArticleForm.propTypes = { article: PropTypes.object, onClose: PropTypes.func.isRequired, onSaved: PropTypes.func.isRequired };
