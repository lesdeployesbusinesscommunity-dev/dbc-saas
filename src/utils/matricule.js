// Matricule saisi à la main par l'admin (validation d'une demande, ajout ou
// modification d'un membre). Mêmes règles que le serveur (voir
// backend/src/modules/adhesion/domaine/matricule.ts, normaliserMatriculeManuel) :
// 3 à 30 caractères, lettres sans accent, chiffres et tirets, en majuscules.
// Vide = le serveur attribue un matricule automatique.

// Pendant la saisie : majuscules, espaces remplacés par des tirets, le reste retiré.
export function formaterSaisieMatricule(valeur) {
  return valeur
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 30);
}

// true si vide (matricule automatique) ou au bon format.
export function matriculeValide(valeur) {
  const matricule = valeur.trim();
  return matricule === "" || /^[A-Z0-9][A-Z0-9-]{2,29}$/.test(matricule);
}
