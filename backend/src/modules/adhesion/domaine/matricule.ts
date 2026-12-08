import { ResultatOperation } from '../../../commun/domaine/resultat-operation';

/**
 * Format DBC-AAAA-XXXXX (cahier des charges, §4.1) : année + numéro séquentiel
 * sur 4 chiffres + 1 chiffre de contrôle Luhn. Fonction pure — le numéro de
 * séquence est fourni par l'appelant (obtenu via une séquence Postgres côté
 * infrastructure, pour garantir l'unicité sans condition de course).
 */
function chiffreLuhn(chiffres: string): number {
  let somme = 0;
  let doubler = true;
  for (let i = chiffres.length - 1; i >= 0; i--) {
    let chiffre = Number(chiffres[i]);
    if (doubler) {
      chiffre *= 2;
      if (chiffre > 9) {
        chiffre -= 9;
      }
    }
    somme += chiffre;
    doubler = !doubler;
  }
  const modulo = somme % 10;
  return modulo === 0 ? 0 : 10 - modulo;
}

export function genererMatricule(annee: number, numeroSequence: number): string {
  const sequence = String(numeroSequence).padStart(4, '0');
  const controle = chiffreLuhn(sequence);
  return `DBC-${annee}-${sequence}${controle}`;
}

/**
 * Matricule choisi À LA MAIN par l'administrateur (à la validation d'une
 * demande, à la création ou à la modification d'un membre) au lieu du
 * matricule automatique. Format libre mais sûr : 3 à 30 caractères, lettres
 * sans accent, chiffres et tirets, commençant par une lettre ou un chiffre.
 * Mis en majuscules : la connexion par matricule compare en majuscules (voir
 * ConnecterUtilisateurUseCase), "dbc-0234" et "DBC-0234" sont donc le même.
 */
export function normaliserMatriculeManuel(saisie: string): ResultatOperation<string> {
  const matricule = saisie.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{2,29}$/.test(matricule)) {
    return ResultatOperation.echec(
      'Matricule invalide : 3 à 30 caractères, uniquement des lettres sans accent, des chiffres et des tirets (ex. DBC-0234-DE-7604).',
    );
  }
  return ResultatOperation.ok(matricule);
}
