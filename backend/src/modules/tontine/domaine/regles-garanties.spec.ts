import {
  classerParPriorite,
  contributionFondsReserve,
  etapeRelance,
  joursDeRetard,
  noteCoins,
  noteNiveau,
  noteRecommandation,
  noteRegularite,
  noteUrgence,
  partageDemission,
  penaliteRetard,
  scorePriorite,
  signerVersement,
} from './regles-garanties';

describe('Règles de garantie de la Tontine Royale (domaine)', () => {
  it('ajoute 5 % de la cotisation pour le Fonds de Réserve', () => {
    expect(contributionFondsReserve(10_000)).toBe(500);
    expect(contributionFondsReserve(5_000)).toBe(250);
  });

  it('compte les jours de retard entiers', () => {
    const echeance = new Date('2026-10-01T09:00:00Z');
    expect(joursDeRetard(echeance, new Date('2026-09-30T09:00:00Z'))).toBe(0);
    expect(joursDeRetard(echeance, new Date('2026-10-09T10:00:00Z'))).toBe(8);
  });

  it('applique le barème des pénalités de retard', () => {
    expect(penaliteRetard(0, 0, 10_000).montant).toBe(0);
    expect(penaliteRetard(3, 0, 10_000)).toEqual({ taux: 0.2, montant: 2_000, gravite: 'court' });
    expect(penaliteRetard(10, 0, 10_000).taux).toBe(0.3);
    expect(penaliteRetard(20, 1, 10_000).taux).toBe(0.4);
    expect(penaliteRetard(45, 0, 10_000)).toMatchObject({ taux: 0.5, gravite: 'grave' });
    expect(penaliteRetard(2, 2, 10_000)).toMatchObject({ taux: 0.8, gravite: 'recidive' });
  });

  it('fait monter l’escalade selon le retard', () => {
    expect(etapeRelance(0)).toBeNull();
    expect(etapeRelance(2)).toBe('rappel');
    expect(etapeRelance(5)).toBe('responsable');
    expect(etapeRelance(12)).toBe('parrain');
    expect(etapeRelance(18)).toBe('caution');
    expect(etapeRelance(25)).toBe('fonds_reserve');
  });

  it('calcule chaque critère du Score de Priorité', () => {
    expect(noteUrgence('investissement_productif')).toBe(30);
    expect(noteUrgence(null)).toBe(0);

    expect(noteRegularite([{ joursRetard: 0 }, { joursRetard: 0 }], false)).toBe(25);
    expect(noteRegularite([{ joursRetard: 3 }], false)).toBe(20);
    expect(noteRegularite([{ joursRetard: 3 }, { joursRetard: 1 }], false)).toBe(15);
    expect(noteRegularite([{ joursRetard: 10 }], false)).toBe(10);
    expect(noteRegularite([{ joursRetard: 40 }, { joursRetard: 2 }], false)).toBe(5);
    expect(noteRegularite([], true)).toBe(0);

    expect(noteCoins(1200)).toBe(20);
    expect(noteCoins(250)).toBe(10);
    expect(noteCoins(10)).toBe(0);

    expect(noteNiveau(6, false)).toBe(15);
    expect(noteNiveau(3, false)).toBe(10);
    expect(noteNiveau(2, false)).toBe(5);
    expect(noteNiveau(8, true)).toBe(0);

    // Critère 5 : moyenne arrondie de la note du parrain, 3 sans note, −5 sur veto validé.
    expect(noteRecommandation(10, false)).toBe(10);
    expect(noteRecommandation(7.5, false)).toBe(8);
    expect(noteRecommandation(7.4, false)).toBe(7);
    expect(noteRecommandation(0, false)).toBe(0);
    expect(noteRecommandation(null, false)).toBe(3);
    expect(noteRecommandation(9, true)).toBe(-5);

    expect(scorePriorite({ urgence: 30, regularite: 25, coins: 18, niveau: 15, recommandation: 7 }).total).toBe(95);
  });

  it('classe par score, puis parrain avant-dernier et responsable dernier', () => {
    const ordre = classerParPriorite([
      { participationId: 'responsable', score: 99, role: 'responsable', tirage: 0.1 },
      { participationId: 'marie', score: 97, role: 'membre', tirage: 0.5 },
      { participationId: 'parrain', score: 98, role: 'parrain', tirage: 0.2 },
      { participationId: 'paul', score: 85, role: 'membre', tirage: 0.9 },
      { participationId: 'jean-a', score: 68, role: 'membre', tirage: 0.7 },
      { participationId: 'jean-b', score: 68, role: 'membre', tirage: 0.3 },
    ]);
    expect(ordre).toEqual(['marie', 'paul', 'jean-b', 'jean-a', 'parrain', 'responsable']);
  });

  it('partage les cotisations d’un démissionnaire : 80 / 10 / 5 / 5', () => {
    expect(partageDemission(40_000)).toEqual({ rembourse: 32_000, fondsReserve: 4_000, groupe: 2_000, frais: 2_000 });
  });

  it('exige deux signatures d’administrateurs différents', () => {
    expect(signerVersement({ premierSignataireId: null }, null)).toHaveProperty('erreur');
    expect(signerVersement({ premierSignataireId: null }, 'admin-1')).toEqual({ complet: false, premierSignataireId: 'admin-1' });
    expect(signerVersement({ premierSignataireId: 'admin-1' }, 'admin-1')).toHaveProperty('erreur');
    expect(signerVersement({ premierSignataireId: 'admin-1' }, 'admin-2')).toEqual({ complet: true, premierSignataireId: 'admin-1' });
  });
});
