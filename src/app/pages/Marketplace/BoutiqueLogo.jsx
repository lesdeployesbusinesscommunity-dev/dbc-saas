// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { Avatar } from "app/pages/Admin/components/Avatar";
import { boutiqueLogo } from "./marketplaceData";

// ----------------------------------------------------------------------

// Le logo d'une boutique : sa photo (public/marketplace/boutiques/<slug>-logo.jpg)
// si elle existe, sinon un rond avec les initiales du nom.
export function BoutiqueLogo({ boutique, size = "size-10", className }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <Avatar name={boutique.name} size={size} className={className} />;
  return (
    <img
      src={boutiqueLogo(boutique)}
      alt={boutique.name}
      onError={() => setMissing(true)}
      className={clsx(size, "shrink-0 rounded-full bg-white object-cover", className)}
    />
  );
}

BoutiqueLogo.propTypes = {
  boutique: PropTypes.object.isRequired,
  size: PropTypes.string,
  className: PropTypes.string,
};
