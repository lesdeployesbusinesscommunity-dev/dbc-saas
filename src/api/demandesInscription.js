// Local Imports
import { httpClient } from "./httpClient";

// ----------------------------------------------------------------------

// POST /demandes-inscription — public, soumis par un visiteur (formulaire
// Inscription). Le backend cree une demande "en_attente" ; un admin la
// valide ensuite (voir valider ci-dessous), il n'y a pas d'auto-inscription
// en libre-service.
export async function creerDemande(payload) {
  const { data } = await httpClient.post("/demandes-inscription", payload);
  return data;
}

// GET /demandes-inscription (admin) — demandes en attente de validation.
export async function listerEnAttente() {
  const { data } = await httpClient.get("/demandes-inscription");
  return data;
}

// POST /demandes-inscription/:id/valider (admin) — cree le compte + le
// membre avec le mot de passe temporaire fourni par l'admin, et le matricule
// qu'il a choisi (absent ou vide = matricule automatique).
export async function valider(id, { temporaryPassword, membershipNumber }) {
  const { data } = await httpClient.post(
    `/demandes-inscription/${id}/valider`,
    { temporaryPassword, ...(membershipNumber ? { membershipNumber } : {}) },
  );
  return data;
}

// POST /demandes-inscription/:id/rejeter (admin).
export async function rejeter(id) {
  const { data } = await httpClient.post(
    `/demandes-inscription/${id}/rejeter`,
    {},
  );
  return data;
}
