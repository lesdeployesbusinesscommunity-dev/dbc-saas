// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { categoryOf } from "./marketplaceData";

// ----------------------------------------------------------------------

// Le visuel d'un article ou d'une boutique : la vraie photo quand elle existe,
// sinon un dégradé aux couleurs de la catégorie avec son icône.
// "sources" : les adresses de photo à essayer, dans l'ordre (la photo de
// l'article, puis celle de sa catégorie) ; une photo qui ne charge pas est
// écartée et on passe à la suivante, jusqu'au visuel de couleur. "className"
// donne la taille et les arrondis ; "iconClass" la taille de l'icône.
export function CoverArt({ category, tone, sources = [], className, iconClass = "size-10" }) {
  const [failed, setFailed] = useState([]);
  const src = sources.find((candidate) => !failed.includes(candidate));
  const { Icon, tone: categoryTone } = categoryOf(category);

  if (src) {
    return (
      <div className={clsx("relative overflow-hidden bg-gray-100", className)}>
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed((list) => [...list, src])}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={clsx("flex items-center justify-center bg-gradient-to-br text-white/90", tone ?? categoryTone, className)}
    >
      <Icon className={iconClass} />
    </div>
  );
}

CoverArt.propTypes = {
  category: PropTypes.string,
  tone: PropTypes.string,
  sources: PropTypes.arrayOf(PropTypes.string),
  className: PropTypes.string,
  iconClass: PropTypes.string,
};
