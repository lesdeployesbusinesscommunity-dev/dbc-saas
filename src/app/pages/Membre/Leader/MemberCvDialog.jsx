// Local Imports
import { DossierCV } from "app/pages/Admin/Inscriptions/DossierCV";
import { MemberCvSections } from "./MemberCvSections";

// ----------------------------------------------------------------------

// Le CV complet d'un membre de l'antenne, ouvert depuis "Mon antenne" : le
// même dossier qu'à l'administration (identité, coordonnées, justificatif,
// choix de tontine, parrainage, entretien), en lecture seule et sans le numéro
// de pièce d'identité, complété de l'évolution de ses cotisations et de ses
// formations (voir MemberCvSections.jsx). "cv" vient de useMemberCvLookup.
// Le leader ne peut ouvrir que les membres de SON antenne (voir leaderAccess.js).
export function MemberCvDialog({ member, cv, onClose }) {
  if (!member || !cv) return null;
  return (
    <DossierCV
      registration={cv.registration}
      onClose={onClose}
      hideCni
      readOnly
      extraSections={<MemberCvSections member={member} profile={cv.profile} />}
    />
  );
}
