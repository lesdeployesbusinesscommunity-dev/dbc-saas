import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TourTontine } from '../domaine/tour-tontine';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

/**
 * Remise d'une cagnotte attribuée. Garantie n°8 du mémoire : le versement
 * exige la signature de DEUX administrateurs différents (fondateur + membre du
 * Comité de Gouvernance). La première signature est enregistrée ; la seconde
 * marque la cagnotte versée et prévient le bénéficiaire. Le versement
 * lui-même se fait hors plateforme : le module Paiements ne gère pour
 * l'instant que les encaissements.
 */
@Injectable()
export class VerserCagnotteUseCase {
  constructor(
    private readonly tours: TourTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  async executer(commande: { tourId: string; signataireId: string | null | undefined }): Promise<TourTontine> {
    const tour = await this.tours.trouverParId(commande.tourId);
    if (!tour) {
      throw new NotFoundException('Tour introuvable');
    }
    const resultat = tour.signerVersement(commande.signataireId, new Date());
    if (!resultat.succes) {
      throw new BadRequestException(resultat.erreur);
    }
    const signe = await this.tours.sauvegarder(tour);
    const complet = resultat.valeur!;

    await this.enregistrerAudit.executer({
      action: complet ? 'cagnotte_tontine_versee' : 'cagnotte_tontine_premiere_signature',
      typeEntite: 'TourTontine',
      acteurId: commande.signataireId ?? null,
      metadonnees: { tourId: signe.id, groupeId: signe.groupeId, beneficiaireMembreId: signe.beneficiaireMembreId, montant: signe.montant },
    });

    if (complet && signe.beneficiaireMembreId) {
      await this.notifier.executer({
        destinataireMembreId: signe.beneficiaireMembreId,
        groupeId: signe.groupeId,
        type: 'cagnotte_attribuee',
        message: `Votre cagnotte de ${signe.montant} FCFA vous a été remise. Vous avez 7 jours pour la contester si besoin.`,
      });
    }
    return signe;
  }
}
