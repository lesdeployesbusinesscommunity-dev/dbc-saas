// Import Dependencies
import clsx from "clsx";
import PropTypes from "prop-types";

// Local Imports
import { useStaggerDelay } from "hooks";

// ----------------------------------------------------------------------

// Carte générique des sections de la page Visiteur : apparition en fondu +
// glissement en cascade (via useStaggerDelay), puis léger soulèvement au
// survol. Les classes de couleur sont passées en toutes lettres par
// l'appelant (Tailwind ne génère que les classes qu'il voit écrites).
export function FadeCard({ isInView, delay = 0, className, children }) {
  const transitionDelay = useStaggerDelay(isInView, delay, 800);

  return (
    <div
      className={clsx(
        "rounded-xl border border-gray-200 bg-white p-5 transition-all duration-700 ease-out",
        "hover:-translate-y-1 hover:shadow-lg",
        isInView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
        className,
      )}
      style={{ transitionDelay }}
    >
      {children}
    </div>
  );
}

FadeCard.propTypes = {
  isInView: PropTypes.bool.isRequired,
  delay: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node,
};
