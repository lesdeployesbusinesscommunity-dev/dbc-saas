// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { Avatar } from "app/pages/Admin/components/Avatar";
import { boutiqueLogo } from "./marketplaceData";

// ----------------------------------------------------------------------

// Le logo d'une boutique : la photo téléversée par le vendeur s'il en a mis une
// (et qu'elle se charge), sinon un rond avec les initiales du nom.
export function BoutiqueLogo({ boutique, size = "size-10", className }) {
  const [missing, setMissing] = useState(false);
  const src = boutiqueLogo(boutique);
  if (missing || !src) return <Avatar name={boutique.name} size={size} className={className} />;
  return (
    <img
      src={src}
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
