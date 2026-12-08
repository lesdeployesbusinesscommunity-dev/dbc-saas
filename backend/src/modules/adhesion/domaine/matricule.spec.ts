import { genererMatricule, normaliserMatriculeManuel } from './matricule';

describe('genererMatricule', () => {
  it('respecte le format DBC-AAAA-XXXXX', () => {
    const matricule = genererMatricule(2026, 1);
    expect(matricule).toMatch(/^DBC-2026-\d{5}$/);
  });

  it('est déterministe pour un même numéro de séquence', () => {
    expect(genererMatricule(2026, 42)).toBe(genererMatricule(2026, 42));
  });

  it('produit des matricules différents pour des séquences différentes', () => {
    expect(genererMatricule(2026, 1)).not.toBe(genererMatricule(2026, 2));
  });
});

describe('normaliserMatriculeManuel', () => {
  it('accepte un matricule personnalisé et le met en majuscules', () => {
    const resultat = normaliserMatriculeManuel('  dbc-0234-de-7604 ');
    expect(resultat.succes).toBe(true);
    expect(resultat.valeur).toBe('DBC-0234-DE-7604');
  });

  it('refuse les espaces, accents et caractères spéciaux', () => {
    expect(normaliserMatriculeManuel('DBC 0234').succes).toBe(false);
    expect(normaliserMatriculeManuel('DBC-É12').succes).toBe(false);
    expect(normaliserMatriculeManuel('DBC/0234').succes).toBe(false);
  });

  it('refuse un matricule trop court, trop long ou commençant par un tiret', () => {
    expect(normaliserMatriculeManuel('AB').succes).toBe(false);
    expect(normaliserMatriculeManuel('A'.repeat(31)).succes).toBe(false);
    expect(normaliserMatriculeManuel('-DBC-01').succes).toBe(false);
  });
});
