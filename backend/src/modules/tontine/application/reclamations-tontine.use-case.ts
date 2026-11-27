import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ReclamationTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { MotifReclamation, ReclamationTontine } from '../domaine/reclamation-tontine';
import { TourTontineRepositoryPort } from '../domaine/tour-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

/**
 * Contestation d'une cagnotte (3.6.6 b du mémoire) : un membre de la vague
 * réclame dans les 7 jours, l'administration (Comité de médiation) décide sous
 * 72 heures en s'appuyant sur le journal d'audit, puis le membre peut demander
 * une médiation externe.
 */
@Injectable()
export class ReclamationsTontineUseCase {
  constructor(
    private readonly reclamations: ReclamationTontineRepositoryPort,
    private readonly tours: TourTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  async deposer(params: { membreId: string; tourId: string; motif: MotifReclamation; description: string }): Promise<ReclamationTontine> {
    const tour = await this.tours.trouverParId(params.tourId);
    if (!tour || !tour.clotureLe) {
      throw new NotFoundException('Cagnotte introuvable ou pas encore attribuée');
    }
    const membres = await this.participations.listerParGroupe(tour.groupeId);
    if (!membres.some((p) => p.membreId === params.membreId)) {
      throw new ForbiddenException('Seul un membre de la vague peut contester une de ses cagnottes');
    }
    const resultat = ReclamationTontine.deposer({
      ...params,
      groupeId: tour.groupeId,
      attribueeLe: tour.clotureLe,
      maintenant: new Date(),
    });
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const reclamation = await this.reclamations.sauvegarder(resultat.valeur!);

    const groupe = await this.groupes.trouverParId(tour.groupeId);
    if (groupe?.responsableMembreId) {
      await this.notifier.executer({
        destinataireMembreId: groupe.responsableMembreId,
        groupeId: tour.groupeId,
        type: 'reclamation',
        message: `Réclamation déposée sur la cagnotte n°${tour.numero} de la vague n°${groupe.numero} : décision attendue sous 72 heures.`,
      });
    }
    return reclamation;
  }

  async decider(id: string, acceptee: boolean, decision: string, acteurId: string | null): Promise<ReclamationTontine> {
    const reclamation = await this.trouver(id);
    const resultat = reclamation.decider(acceptee, decision, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const decidee = await this.reclamations.sauvegarder(reclamation);
    await this.notifier.executer({
      destinataireMembreId: decidee.membreId,
      groupeId: decidee.groupeId,
      type: 'reclamation',
      message:
        `Votre réclamation a été ${acceptee ? 'acceptée' : 'rejetée'} : ${decidee.decision}` +
        (acceptee ? '' : ' Vous pouvez demander une médiation externe.'),
    });
    await this.enregistrerAudit.executer({
      action: 'reclamation_tontine_decidee',
      typeEntite: 'ReclamationTontine',
      acteurId,
      metadonnees: { reclamationId: decidee.id, acceptee, decision: decidee.decision },
    });
    return decidee;
  }

  async demanderMediation(id: string, membreId: string): Promise<ReclamationTontine> {
    const reclamation = await this.trouver(id);
    if (reclamation.membreId !== membreId) {
      throw new ForbiddenException('Seul l’auteur de la réclamation peut demander une médiation');
    }
    const resultat = reclamation.demanderMediation();
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    return this.reclamations.sauvegarder(reclamation);
  }

  lister() {
    return this.reclamations.listerToutes();
  }

  listerPourMembre(membreId: string) {
    return this.reclamations.listerParMembre(membreId);
  }

  private async trouver(id: string): Promise<ReclamationTontine> {
    const reclamation = await this.reclamations.trouverParId(id);
    if (!reclamation) throw new NotFoundException('Réclamation introuvable');
    return reclamation;
  }
}
