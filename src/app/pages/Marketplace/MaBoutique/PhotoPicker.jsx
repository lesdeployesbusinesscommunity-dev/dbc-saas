// Import Dependencies
import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { PhotoIcon, XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { televerserFichier } from "api/fichiers";

// ----------------------------------------------------------------------

// Choisir une photo : elle est envoyée tout de suite au serveur (POST /fichiers)
// et c'est son adresse ("value") qui est gardée dans le formulaire.
// "shape" : "wide" (couverture), "square" (article) ou "round" (logo).
export function PhotoPicker({ label, value, onChange, shape = "square" }) {
  const { t } = useTranslation();
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError(t("marketplace.myShop.photoNotImage"));
    if (file.size > 5 * 1024 * 1024) return setError(t("marketplace.myShop.photoTooBig"));
    setError("");
    setProgress(0);
    try {
      const { url } = await televerserFichier(file, { onProgress: setProgress });
      onChange(url);
    } catch (err) {
      setError(err?.detail || err?.message || t("marketplace.myShop.photoError"));
    } finally {
      setProgress(null);
    }
  };

  const frame = {
    wide: "h-28 w-full rounded-2xl",
    square: "size-28 rounded-2xl",
    round: "size-24 rounded-full",
  }[shape];

  return (
    <div>
      <p className="text-sm font-semibold text-gray-700">{label}</p>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={progress !== null}
          className={clsx(
            "relative flex shrink-0 items-center justify-center overflow-hidden bg-gray-50 text-gray-400 ring-1 ring-dashed ring-gray-300 transition-colors hover:bg-gray-100",
            frame,
          )}
        >
          {value ? (
            <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <PhotoIcon aria-hidden="true" className="size-8" />
          )}
          {progress !== null && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/80 text-xs font-bold text-gray-700">{progress} %</span>
          )}
          <span className="sr-only">{t("marketplace.myShop.choosePhoto")}</span>
        </button>
        <div className="space-y-1 text-xs text-gray-500">
          <button type="button" onClick={() => input.current?.click()} className="font-semibold text-[#52A2DF] hover:underline">
            {value ? t("marketplace.myShop.changePhoto") : t("marketplace.myShop.choosePhoto")}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="flex items-center gap-1 font-semibold text-gray-500 hover:text-red-600">
              <XMarkIcon aria-hidden="true" className="size-3.5" />
              {t("marketplace.myShop.removePhoto")}
            </button>
          )}
          <p>{t("marketplace.myShop.photoHint")}</p>
        </div>
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      <input ref={input} type="file" accept="image/*" onChange={pick} className="hidden" />
    </div>
  );
}

PhotoPicker.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  shape: PropTypes.oneOf(["wide", "square", "round"]),
};
