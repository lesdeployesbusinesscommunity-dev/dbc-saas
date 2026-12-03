// Import Dependencies
import { useCallback } from "react";

// Local Imports
import { useRegistrations } from "app/pages/Admin/Inscriptions/registrationsStore";
import { listMembers, useMembersStore } from "app/pages/Admin/Membres/membersStore";

// ----------------------------------------------------------------------

const sameText = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// Renvoie { registration, profile } : le dossier à afficher et la fiche membre (ou null).
// Le CV d'un membre de l'antenne, toujours présenté comme un dossier
// d'inscription (même mise en page que côté administration) :
//  1. son vrai dossier d'inscription s'il existe (retrouvé par matricule) ;
//  2. sinon un dossier RECONSTRUIT avec ce que l'on sait de lui (fiche membre
//     de l'administration, puis infos de l'antenne) — les rubriques inconnues
//     (date de naissance, justificatif...) s'affichent « — ». "direct: true"
//     signale à DossierCV qu'il n'y a ni entretien ni justificatif à montrer.
export function useMemberCvLookup() {
  const registrations = useRegistrations();
  const snapshot = useMembersStore();

  return useCallback(
    (member) => {
      if (!member) return null;
      const registration = registrations.find(
        (item) => member.matricule && item.matricule && sameText(item.matricule, member.matricule),
      );
      const profile = listMembers(snapshot).find((item) =>
        member.matricule ? sameText(item.matricule, member.matricule) : sameText(item.name, member.name),
      );
      if (registration) return { registration, profile: profile ?? null };

      const [firstName, ...rest] = String(member.name ?? "").trim().split(/\s+/);
      const dossier = {
        id: `cv-${member.key}`,
        ref: member.matricule || profile?.matricule || "—",
        direct: true,
        createdAt: profile?.joinedAt ?? member.joinedAt ?? null,
        prenom: firstName ?? "",
        nom: rest.join(" "),
        email: profile?.email || member.email || "—",
        whatsapp: profile?.whatsapp || member.phone || "—",
        pays: profile?.country || "—",
        ville: String(profile?.city ?? member.city ?? "").split(",")[0].trim(),
        dateNaissance: "",
        cni: "",
        travail: profile?.domain || "—",
        tontine: member.levelKey ?? profile?.levelKey ?? "",
        parrain: profile?.sponsorMatricule ?? "",
        justificatif: null,
        status: "acceptee",
        assignment: null,
        interview: null,
        matricule: member.matricule || profile?.matricule || "",
      };
      return { registration: dossier, profile: profile ?? null };
    },
    [registrations, snapshot],
  );
}
