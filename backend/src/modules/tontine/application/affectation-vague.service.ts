import { BadRequestException, Injectable } from '@nestjs/common';
import { GroupeTontine } from '../domaine/groupe-tontine';
import { ParticipationTontine } from '../domaine/participation-tontine';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { TourTontine } from '../domaine/tour-tontine';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { ClassementVagueService } from './classement-vague.service';

/**
 * Ajoute un membre à une vague, que ce soit sur sa demande (4.2) ou depuis la
 * liste d'attente à l'ouverture d'une vague (4.1). Son rang = ordre d'arrivée ;
 * sa place pour bouffer est fixée par le classement (Score de Priorité DBC) —
 * s'il arrive après sa publication, il prend la dernière place des membres.
 * Seuls les membres ACTIFS comptent dans la limite de 11 : un remplaçant peut
 * prendre la place d'un démissionnaire. Si tous les membres présents avaient déjà
 * bouffé, aucun tour n'était en cours : on en rouvre un pour le nouveau venu.
 */
@Injectable()
export class AffectationVagueService {
  constructor(
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly tours: TourTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly classement: ClassementVagueService,
  ) {}

  async ajouter(groupe: GroupeTontine, membreId: string): Promise<ParticipationTontine> {
    const membres = await this.participations.listerParGroupe(groupe.id!);
    const accueil = groupe.peutAccueillir(membres.filter((m) => m.estActive).length);
    if (!accueil.succes) {
      throw new BadRequestException(accueil.erreur);
    }

    const rang = Math.max(0, ...membres.map((m) => m.rang)) + 1;
    const resultat = ParticipationTontine.creer({ groupeId: groupe.id!, membreId, rang });
    if (!resultat.succes) {
      throw new BadRequestException(resultat.erreur);
    }
    let participation = await this.participations.sauvegarder(resultat.valeur!);
    await this.classement.integrerNouveauVenu(groupe, participation);
    participation = (await this.participations.trouverParId(participation.id!)) ?? participation;

    const tourEnCours = await this.tours.trouverEnCours(groupe.id!);
    if (!tourEnCours) {
      const tours = await this.tours.listerParGroupe(groupe.id!);
      await this.tours.sauvegarder(
        TourTontine.ouvrir({ groupeId: groupe.id!, numero: tours.length + 1, montant: groupe.montantCagnotte }),
      );
    }

    await this.notifier.executer({
      destinataireMembreId: membreId,
      groupeId: groupe.id!,
      type: 'vague_rejointe',
      message:
        `Bienvenue dans la vague n°${groupe.numero} ! ` +
        (participation.ordrePassage
          ? `Vous êtes n°${participation.ordrePassage} dans l'ordre de passage. `
          : `Votre place dans l'ordre de passage sera fixée par le classement (Score de Priorité DBC). `) +
        `Votre 1re cotisation (pour DBC) est due dès aujourd'hui.`,
    });

    return participation;
  }
}
