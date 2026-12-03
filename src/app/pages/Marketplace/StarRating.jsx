// Import Dependencies
import PropTypes from "prop-types";
import { StarIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

// ----------------------------------------------------------------------

// Cinq étoiles, remplies jusqu'à la note (arrondie à l'étoile entière la plus
// proche). Le texte lu par les lecteurs d'écran est fourni par "label".
export function StarRating({ value, label, className }) {
  const filled = Math.round(value);
  return (
    <span role="img" aria-label={label} className={clsx("inline-flex items-center", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} aria-hidden="true" className={clsx("size-4", n <= filled ? "text-amber-400" : "text-gray-200")} />
      ))}
    </span>
  );
}

StarRating.propTypes = {
  value: PropTypes.number.isRequired,
  label: PropTypes.string,
  className: PropTypes.string,
};
