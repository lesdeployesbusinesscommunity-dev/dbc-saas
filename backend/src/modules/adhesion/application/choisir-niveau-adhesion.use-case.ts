import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Membre, ProfilMembre } from '../domaine/membre';
import { MembreRepositoryPort } from '../domaine/membre.repository.port';
import { NiveauAdhesionRepositoryPort } from '../domaine/niveau-adhesion.repository.port';
import { HistoriqueNiveauMembre } from '../domaine/historique-niveau-membre';
import { genererMatricule, normaliserMatriculeManuel } from '../domaine/matricule';

export interface ChoisirNiveauAdhesionCommande {
  utilisateurId: string;
  codeNiveau: string;
  /** Recopié de la demande d'inscription validée (voir ValiderDemandeInscriptionUseCase). */
  profil?: Partial<ProfilMembre>;
  /** Matricule choisi par l'administrateur ; absent ou vide = attribution automatique. */
  matricule?: string;
}

/**
 * Orchestration pure. Correspond au cas d'utilisation 2.1 du cahier de
 * conception — inclus par "S'inscrire" (1.1), mais implémenté ici comme une
 * étape distincte de l'onboarding (cahier des charges §4.1 : "Onboarding
 * guidé 3 étapes — Bienvenue / Mon niveau / Ma première tontine"), pour ne
 * pas coupler le module Identité & accès au module Adhésion.
 */
@Injectable()
export class ChoisirNiveauAdhesionUseCase {
  constructor(
    private readonly membres: MembreRepositoryPort,
    private readonly niveaux: NiveauAdhesionRepositoryPort,
  ) {}

  async executer(commande: ChoisirNiveauAdhesionCommande): Promise<Membre> {
    const existant = await this.membres.trouverParId(commande.utilisateurId);
    if (existant) {
      throw new ConflictException('Un niveau a déjà été choisi pour ce compte');
    }

    const niveau = await this.niveaux.trouverParCode(commande.codeNiveau);
    if (!niveau) {
      throw new NotFoundException('Niveau d’adhésion inconnu');
    }

    const matricule = commande.matricule?.trim()
      ? await this.verifierMatriculeDisponible(commande.matricule)
      : genererMatricule(new Date().getFullYear(), await this.membres.prochainNumeroSequenceMatricule());

    const membre = Membre.creer({ id: commande.utilisateurId, matricule, niveauActuelId: niveau.id, profil: commande.profil });
    const membreSauvegarde = await this.membres.sauvegarder(membre);

    await this.membres.ajouterHistorique(
      HistoriqueNiveauMembre.ouvrir({
        membreId: membreSauvegarde.id,
        niveauId: niveau.id,
        motif: 'Choix initial du niveau à l’inscription',
      }),
    );

    return membreSauvegarde;
  }

  /**
   * Contrôle un matricule saisi à la main (format + unicité) et le renvoie
   * normalisé. Appelé AVANT de créer le compte par les écrans d'admin, pour
   * qu'un matricule refusé ne laisse pas derrière lui un compte sans adhésion.
   * "membreIdActuel" : le membre qui porte déjà ce matricule n'est pas un doublon.
   */
  async verifierMatriculeDisponible(saisie: string, membreIdActuel?: string): Promise<string> {
    const resultat = normaliserMatriculeManuel(saisie);
    if (!resultat.succes) {
      throw new BadRequestException(resultat.erreur);
    }
    const porteur = await this.membres.trouverParMatricule(resultat.valeur!);
    if (porteur && porteur.id !== membreIdActuel) {
      throw new ConflictException(`Le matricule ${resultat.valeur} est déjà attribué à un autre membre.`);
    }
    return resultat.valeur!;
  }
}
