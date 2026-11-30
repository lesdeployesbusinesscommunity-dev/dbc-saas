import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Utilisateur } from '../domaine/utilisateur';
import { UtilisateurRepositoryPort } from '../domaine/utilisateur.repository.port';
import { HacheurMotDePassePort } from '../domaine/hacheur-mot-de-passe.port';

/**
 * Crée le tout premier compte administrateur au démarrage, à partir de
 * ADMIN_PHONE et ADMIN_PASSWORD. Sans lui, personne ne pourrait valider les
 * demandes d'adhésion (il n'y a pas d'inscription libre).
 *
 * Ne fait rien si les deux variables ne sont pas définies, ou si un admin
 * existe déjà : modifier ADMIN_PASSWORD ensuite ne change donc PAS le mot de
 * passe d'un admin existant. Si le numéro correspond à un compte existant,
 * ce compte est promu admin et garde son mot de passe actuel.
 */
@Injectable()
export class AdminInitialBootstrap implements OnModuleInit {
  private readonly logger = new Logger(AdminInitialBootstrap.name);

  constructor(
    private readonly config: ConfigService,
    private readonly utilisateurs: UtilisateurRepositoryPort,
    private readonly hacheur: HacheurMotDePassePort,
  ) {}

  async onModuleInit(): Promise<void> {
    const telephone = this.config.get<string>('admin.telephoneInitial');
    const motDePasse = this.config.get<string>('admin.motDePasseInitial');
    if (!telephone || !motDePasse) {
      return;
    }

    if (await this.utilisateurs.existeAdmin()) {
      return;
    }

    const existant = await this.utilisateurs.trouverParTelephone(telephone);
    if (existant) {
      existant.promouvoirAdmin();
      await this.utilisateurs.sauvegarder(existant);
      this.logger.log(`Compte existant ${telephone} promu administrateur (mot de passe inchangé).`);
      return;
    }

    if (motDePasse.length < 8) {
      this.logger.error('ADMIN_PASSWORD doit contenir au moins 8 caractères : admin initial non créé.');
      return;
    }

    const resultat = Utilisateur.creerAdmin({
      telephone,
      motDePasseHache: await this.hacheur.hacher(motDePasse),
    });
    if (!resultat.succes) {
      this.logger.error(`ADMIN_PHONE invalide (${resultat.erreur}) : admin initial non créé.`);
      return;
    }

    await this.utilisateurs.sauvegarder(resultat.valeur!);
    this.logger.log(`Compte administrateur initial créé pour ${telephone}.`);
  }
}
