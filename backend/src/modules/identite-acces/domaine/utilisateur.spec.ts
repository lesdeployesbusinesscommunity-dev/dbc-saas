import { Utilisateur } from './utilisateur';

describe('Utilisateur (domaine)', () => {
  it('refuse un téléphone invalide', () => {
    const resultat = Utilisateur.creer({ telephone: 'abc', motDePasseHache: 'x' });
    expect(resultat.succes).toBe(false);
  });

  it('crée un utilisateur en_attente par défaut', () => {
    const resultat = Utilisateur.creer({ telephone: '+237600000000', motDePasseHache: 'x' });
    expect(resultat.succes).toBe(true);
    expect(resultat.valeur?.statut).toBe('en_attente');
  });

  it('ne peut pas être activé deux fois', () => {
    const utilisateur = Utilisateur.creer({
      telephone: '+237600000000',
      motDePasseHache: 'x',
    }).valeur!;
    utilisateur.activerApresVerification();
    const deuxiemeActivation = utilisateur.activerApresVerification();
    expect(deuxiemeActivation.succes).toBe(false);
  });

  it('un compte créé normalement est « membre », pas admin', () => {
    const utilisateur = Utilisateur.creer({ telephone: '+237600000000', motDePasseHache: 'x' }).valeur!;
    expect(utilisateur.role).toBe('membre');
    expect(utilisateur.estAdmin()).toBe(false);
  });

  it('crée un admin actif directement', () => {
    const resultat = Utilisateur.creerAdmin({ telephone: '+237600000000', motDePasseHache: 'x' });
    expect(resultat.succes).toBe(true);
    expect(resultat.valeur?.statut).toBe('actif');
    expect(resultat.valeur?.estAdmin()).toBe(true);
  });

  it('refuse un admin avec un téléphone invalide', () => {
    expect(Utilisateur.creerAdmin({ telephone: 'abc', motDePasseHache: 'x' }).succes).toBe(false);
  });

  it('promeut un membre existant en admin', () => {
    const utilisateur = Utilisateur.creer({ telephone: '+237600000000', motDePasseHache: 'x' }).valeur!;
    utilisateur.promouvoirAdmin();
    expect(utilisateur.estAdmin()).toBe(true);
  });
});
