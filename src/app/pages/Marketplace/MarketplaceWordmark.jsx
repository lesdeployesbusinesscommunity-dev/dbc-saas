// Import Dependencies
import PropTypes from "prop-types";
import clsx from "clsx";

// ----------------------------------------------------------------------

// Le nom du mode : « DBC » dans la police standard de la plateforme, en gras,
// et « Marketplace » dans une écriture manuscrite (Caveat, chargée dans
// styles/index.css ; "cursive" prend le relais si elle n'est pas disponible).
// Un seul composant pour que le nom soit écrit partout de la même façon : menu
// du profil, barre latérale, écran d'arrivée, titres.
//
// "size" règle la taille des deux mots ensemble (la manuscrite est plus petite
// à corps égal, d'où son agrandissement). "tone" : "dark" pour un fond clair,
// "light" pour un fond sombre (écran d'arrivée).
const sizes = {
  sm: { dbc: "text-sm", hand: "text-xl" },
  md: { dbc: "text-lg", hand: "text-3xl" },
  lg: { dbc: "text-3xl sm:text-4xl", hand: "text-5xl sm:text-6xl" },
  xl: { dbc: "text-5xl sm:text-6xl", hand: "text-7xl sm:text-8xl" },
};

const tones = {
  dark: { dbc: "text-gray-900", hand: "text-[#EE7115]" },
  light: { dbc: "text-white", hand: "text-dbc-gold" },
};

export function MarketplaceWordmark({ size = "md", tone = "dark", className }) {
  const s = sizes[size];
  const c = tones[tone];
  return (
    <span className={clsx("inline-flex items-baseline gap-1.5 leading-none", className)}>
      <span className={clsx("font-extrabold tracking-tight", s.dbc, c.dbc)}>DBC</span>
      <span className={clsx("font-['Caveat',cursive] font-bold", s.hand, c.hand)}>Marketplace</span>
    </span>
  );
}

MarketplaceWordmark.propTypes = {
  size: PropTypes.oneOf(["sm", "md", "lg", "xl"]),
  tone: PropTypes.oneOf(["dark", "light"]),
  className: PropTypes.string,
};
