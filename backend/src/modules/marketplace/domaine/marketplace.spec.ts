import { slugifier, validerArticle, validerAvis, validerBoutique } from './marketplace';

describe('Marketplace — règles', () => {
  describe('slugifier', () => {
    it("retire accents, majuscules et ponctuation", () => {
      expect(slugifier('Beauté Nadia & Co !')).toBe('beaute-nadia-co');
      expect(slugifier("  Saveurs du Terroir d'Ici ")).toBe('saveurs-du-terroir-d-ici');
    });

    it('donne toujours une adresse utilisable', () => {
      expect(slugifier('***')).toBe('boutique');
      expect(slugifier('a'.repeat(100)).length).toBeLessThanOrEqual(60);
    });
  });

  describe('validerBoutique', () => {
    const base = {
      nom: 'Beauté Nadia',
      description: 'Soins du visage et du corps.',
      ville: 'Douala',
      pays: 'Cameroun',
      categories: ['mode', 'sante'],
      whatsapp: '+237 6 99 00 11 22',
    };

    it('accepte une boutique complète et nettoie le WhatsApp', () => {
      const resultat = validerBoutique(base);
      expect(resultat.succes).toBe(true);
      expect(resultat.valeur!.whatsapp).toBe('+237699001122');
      expect(resultat.valeur!.logoUrl).toBeNull();
    });

    it('refuse une catégorie inconnue, aucune catégorie ou plus de trois', () => {
      expect(validerBoutique({ ...base, categories: ['voitures-volantes'] }).succes).toBe(false);
      expect(validerBoutique({ ...base, categories: [] }).succes).toBe(false);
      expect(validerBoutique({ ...base, categories: ['mode', 'sante', 'maison', 'auto'] }).succes).toBe(false);
    });

    it('refuse un nom trop court, une présentation vide ou un numéro invalide', () => {
      expect(validerBoutique({ ...base, nom: 'A' }).succes).toBe(false);
      expect(validerBoutique({ ...base, description: 'court' }).succes).toBe(false);
      expect(validerBoutique({ ...base, whatsapp: 'abc' }).succes).toBe(false);
    });
  });

  describe('validerArticle', () => {
    const base = { nom: 'Miel de forêt 1 kg', categorie: 'alimentation', prix: 6000 };

    it('accepte un article simple : pas de remise, stock illimité, visible', () => {
      const resultat = validerArticle(base);
      expect(resultat.succes).toBe(true);
      expect(resultat.valeur).toMatchObject({ remise: 0, stock: null, visible: true, description: '' });
    });

    it('refuse un prix négatif ou décimal, une remise hors 0-90 %, un stock négatif', () => {
      expect(validerArticle({ ...base, prix: -1 }).succes).toBe(false);
      expect(validerArticle({ ...base, prix: 10.5 }).succes).toBe(false);
      expect(validerArticle({ ...base, remise: 95 }).succes).toBe(false);
      expect(validerArticle({ ...base, stock: -2 }).succes).toBe(false);
    });
  });

  describe('validerAvis', () => {
    it('accepte une note de 1 à 5 avec un commentaire', () => {
      expect(validerAvis(5, ' Très bon vendeur ').valeur).toEqual({ note: 5, commentaire: 'Très bon vendeur' });
    });

    it('refuse une note hors limites ou sans commentaire', () => {
      expect(validerAvis(0, 'Bien').succes).toBe(false);
      expect(validerAvis(6, 'Bien').succes).toBe(false);
      expect(validerAvis(4, '  ').succes).toBe(false);
    });
  });
});
