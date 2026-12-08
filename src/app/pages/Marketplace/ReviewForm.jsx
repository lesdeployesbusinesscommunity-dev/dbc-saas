// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { StarIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { laisserAvis } from "api/marketplace";
import { reloadCatalogue } from "./marketplaceData";

// ----------------------------------------------------------------------

// « Donner mon avis » sur la page d'une boutique : une note de 1 à 5 et un
// commentaire. Un seul avis par membre et par boutique : s'il en a déjà
// laissé un ("existing"), le formulaire le reprend et le remplace.
export function ReviewForm({ slug, existing }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(existing?.text ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[#EE7115] ring-1 ring-[#EE7115]/40 transition-colors hover:bg-[#EE7115]/[0.06]"
      >
        <StarIcon aria-hidden="true" className="size-4" />
        {existing ? t("marketplace.review.edit") : t("marketplace.review.open")}
      </button>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    if (rating < 1) return setError(t("marketplace.review.needRating"));
    if (text.trim().length < 3) return setError(t("marketplace.review.needText"));
    setSaving(true);
    setError("");
    try {
      await laisserAvis(slug, { rating, text: text.trim() });
      await reloadCatalogue();
      setOpen(false);
    } catch (err) {
      setError(err?.detail || err?.message || t("marketplace.review.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <p className="text-sm font-bold text-gray-900">{t("marketplace.review.title")}</p>
      <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            onMouseEnter={() => setHover(value)}
            aria-label={t("marketplace.boutique.ratingOutOf", { rating: value })}
            aria-pressed={rating === value}
            className="rounded p-0.5"
          >
            <StarIcon className={clsx("size-7 transition-colors", (hover || rating) >= value ? "text-amber-400" : "text-gray-200")} />
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="sr-only">{t("marketplace.review.label")}</span>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={t("marketplace.review.placeholder")}
          className="w-full resize-none rounded-2xl border-0 bg-gray-50 p-3 text-sm text-gray-700 outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#52A2DF]"
        />
      </label>
      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-900">
          {t("marketplace.contact.cancel")}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-[#EE7115] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d9650f] disabled:opacity-60"
        >
          {saving ? t("marketplace.review.saving") : t("marketplace.review.submit")}
        </button>
      </div>
    </form>
  );
}

ReviewForm.propTypes = { slug: PropTypes.string.isRequired, existing: PropTypes.object };
