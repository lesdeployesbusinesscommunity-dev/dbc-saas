import { NoteParrainTontine } from './note-parrain-tontine';

const HEURE = 60 * 60 * 1000;
const debut = new Date('2026-11-27T08:00:00Z');
const apres = (heures: number) => new Date(debut.getTime() + heures * HEURE);
const notes = { fiabilite: 8, engagement: 7, espritEquipe: 9, integrite: 6 };

function demande() {
  return NoteParrainTontine.demander({
    groupeId: 'vague',
    participationId: 'participation',
    filleulMembreId: 'filleul',
    parrainMembreId: 'parrain',
    maintenant: debut,
  }).valeur!;
}

describe('Note du mentor-parrain (critère 5, domaine)', () => {
  it('laisse 72 h au parrain', () => {
    const d = demande();
    expect(d.echeanceLe).toEqual(apres(72));
    expect(d.etat(apres(71))).toBe('en_attente');
    expect(d.etat(apres(73))).toBe('expiree');
  });

  it('refuse qu’un membre soit son propre parrain', () => {
    const r = NoteParrainTontine.demander({
      groupeId: 'vague',
      participationId: 'p',
      filleulMembreId: 'meme',
      parrainMembreId: 'meme',
      maintenant: debut,
    });
    expect(r.succes).toBe(false);
  });

  it('prévoit les rappels à 24 h, 48 h et 66 h', () => {
    const d = demande();
    expect(d.rappelsDus(apres(23))).toBe(0);
    expect(d.rappelsDus(apres(24))).toBe(1);
    expect(d.rappelsDus(apres(50))).toBe(2);
    expect(d.rappelsDus(apres(66))).toBe(3);
  });

  it('calcule la moyenne des quatre qualités', () => {
    const d = demande();
    expect(d.moyenne).toBeNull();
    expect(d.noter('parrain', notes, apres(10)).succes).toBe(true);
    expect(d.etat(apres(10))).toBe('notee');
    expect(d.moyenne).toBe(7.5);
    expect(d.rappelsDus(apres(70))).toBe(0);
  });

  it('refuse une note hors délai, en double, d’un autre membre ou hors de 0 à 10', () => {
    expect(demande().noter('parrain', notes, apres(73)).succes).toBe(false);
    expect(demande().noter('quelqu-un', notes, apres(1)).succes).toBe(false);
    expect(demande().noter('parrain', { ...notes, integrite: 11 }, apres(1)).succes).toBe(false);
    expect(demande().noter('parrain', { ...notes, fiabilite: 7.5 }, apres(1)).succes).toBe(false);
    const d = demande();
    d.noter('parrain', notes, apres(1));
    expect(d.noter('parrain', notes, apres(2)).succes).toBe(false);
  });
});
