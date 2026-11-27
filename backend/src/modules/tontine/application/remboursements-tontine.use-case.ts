import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { RemboursementTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { RemboursementTontine } from '../domaine/remboursement-tontine';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { EnregistrerAuditUseCase } from '../../gouvernance/application/enregistrer-audit.use-case';

/** Versement d'un remboursement (démission, décès) : deux signatures d'administrateurs différents. */
@Injectable()
export class RemboursementsTontineUseCase {
  constructor(
    private readonly remboursements: RemboursementTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly enregistrerAudit: EnregistrerAuditUseCase,
  ) {}

  lister(): Promise<RemboursementTontine[]> {
    return this.remboursements.listerTous();
  }

  async signer(id: string, signataireId: string | null | undefined): Promise<RemboursementTontine> {
    const remboursement = await this.remboursements.trouverParId(id);
    if (!remboursement) throw new NotFoundException('Remboursement introuvable');
    const resultat = remboursement.signer(signataireId, new Date());
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    const signe = await this.remboursements.sauvegarder(remboursement);

    await this.enregistrerAudit.executer({
      action: resultat.valeur ? 'remboursement_tontine_verse' : 'remboursement_tontine_premiere_signature',
      typeEntite: 'RemboursementTontine',
      acteurId: signataireId ?? null,
      metadonnees: { remboursementId: signe.id, motif: signe.motif, montant: signe.montant, beneficiaire: signe.beneficiaire },
    });
    if (resultat.valeur && signe.beneficiaire === 'membre') {
      await this.notifier.executer({
        destinataireMembreId: signe.membreId,
        groupeId: signe.groupeId,
        type: 'remboursement',
        message: `Votre remboursement de ${signe.montant} FCFA vous a été versé.`,
      });
    }
    return signe;
  }
}
