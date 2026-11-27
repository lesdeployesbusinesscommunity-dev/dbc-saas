import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { GroupeTontineRepositoryPort } from '../domaine/groupe-tontine.repository.port';
import { ParticipationTontineRepositoryPort } from '../domaine/participation-tontine.repository.port';
import { NoteParrainTontineRepositoryPort } from '../domaine/garanties.repository.ports';
import { NoteParrainTontine, NotesQualites } from '../domaine/note-parrain-tontine';
import { NotifierMembreTontineService } from './notifier-membre-tontine.service';
import { MembreRepositoryPort } from '../../adhesion/domaine/membre.repository.port';
import { ParrainageMlmRepositoryPort } from '../../reseau-mlm/domaine/parrainage-mlm.repository.port';

export interface BilanNotesParrain {
  demandes: number;
  rappels: number;
}

/** Toutes les heures : les rappels à 24 h, 48 h et 66 h partent à l'heure près. */
const INTERVALLE_MS = 60 * 60 * 1000;

const dateHeure = (date: Date) =>
  date.toLocaleString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' });

/**
 * La note du mentor-parrain (critère 5 du Score de Priorité, voir
 * note-parrain-tontine.ts), déclenchée d'office : pour chaque membre d'une
 * vague en cours dont le classement n'est pas encore publié et qui a un
 * parrain direct (réseau de parrainage), une demande est créée une seule fois
 * et le parrain est prévenu ; il est relancé à 24 h, 48 h et 66 h tant qu'il
 * n'a pas noté. Tourne toutes les heures ; l'administration peut aussi le
 * lancer à la main.
 */
@Injectable()
export class NotesParrainTontineService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(NotesParrainTontineService.name);
  private minuterie: NodeJS.Timeout | null = null;

  constructor(
    private readonly groupes: GroupeTontineRepositoryPort,
    private readonly participations: ParticipationTontineRepositoryPort,
    private readonly notes: NoteParrainTontineRepositoryPort,
    private readonly notifier: NotifierMembreTontineService,
    private readonly membres: MembreRepositoryPort,
    private readonly parrainages: ParrainageMlmRepositoryPort,
  ) {}

  onApplicationBootstrap(): void {
    this.minuterie = setInterval(() => {
      this.executer().catch((erreur) => this.logger.error(`Notes des parrains : ${(erreur as Error).message}`));
    }, INTERVALLE_MS);
    this.minuterie.unref?.();
  }

  onModuleDestroy(): void {
    if (this.minuterie) clearInterval(this.minuterie);
  }

  async executer(maintenant = new Date()): Promise<BilanNotesParrain> {
    const bilan: BilanNotesParrain = { demandes: 0, rappels: 0 };

    // 1. Les demandes manquantes, dans les vagues encore avant publication.
    const vagues = (await this.groupes.lister()).filter((g) => g.statut === 'en_cours' && !g.classementPublieLe);
    for (const vague of vagues) {
      const actives = (await this.participations.listerParGroupe(vague.id!)).filter((p) => p.estActive);
      for (const participation of actives) {
        if (await this.notes.trouverParParticipation(participation.id!)) continue;
        const parrainId = (await this.parrainages.listerAncetres(participation.membreId))[0]?.membreId;
        if (!parrainId) continue;
        const resultat = NoteParrainTontine.demander({
          groupeId: vague.id!,
          participationId: participation.id!,
          filleulMembreId: participation.membreId,
          parrainMembreId: parrainId,
          maintenant,
        });
        if (!resultat.succes) continue;
        const demande = await this.notes.sauvegarder(resultat.valeur!);
        bilan.demandes += 1;
        const filleul = await this.nom(demande.filleulMembreId);
        await this.notifier.executer({
          destinataireMembreId: parrainId,
          groupeId: vague.id!,
          type: 'priorite',
          message:
            `Votre filleul ${filleul} est dans la vague n°${vague.numero}. Notez-le de 0 à 10 sur la fiabilité, ` +
            `l'engagement, l'esprit d'équipe et l'intégrité avant le ${dateHeure(demande.echeanceLe)} : ` +
            `votre note compte pour son Score de Priorité.`,
        });
      }
    }

    // 2. Les rappels à 24 h, 48 h et 66 h.
    for (const demande of await this.notes.listerSansNote()) {
      const dus = demande.rappelsDus(maintenant);
      if (dus <= demande.rappelsEnvoyes) continue;
      const heuresRestantes = Math.max(1, Math.ceil((demande.echeanceLe.getTime() - maintenant.getTime()) / 3_600_000));
      await this.notifier.executer({
        destinataireMembreId: demande.parrainMembreId,
        groupeId: demande.groupeId,
        type: 'priorite',
        message:
          `Rappel : il vous reste ${heuresRestantes} h pour noter votre filleul ${await this.nom(demande.filleulMembreId)}. ` +
          `Sans note, son critère « recommandation » prendra la valeur par défaut.`,
      });
      demande.rappelsEnvoyes = dus;
      await this.notes.sauvegarder(demande);
      bilan.rappels += 1;
    }
    return bilan;
  }

  /** Les demandes de note reçues par ce parrain, avec le nom du filleul et sa vague. */
  async mesDemandes(parrainMembreId: string) {
    const demandes = await this.notes.listerParParrain(parrainMembreId);
    return Promise.all(
      demandes.map(async (demande) => ({
        demande,
        filleulNom: await this.nom(demande.filleulMembreId),
        vagueNumero: (await this.groupes.trouverParId(demande.groupeId))?.numero ?? null,
      })),
    );
  }

  async noter(parrainMembreId: string, id: string, notes: NotesQualites, maintenant = new Date()): Promise<NoteParrainTontine> {
    const demande = await this.notes.trouverParId(id);
    if (!demande) throw new NotFoundException('Demande de note introuvable');
    const vague = await this.groupes.trouverParId(demande.groupeId);
    if (vague?.classementPublieLe) {
      throw new BadRequestException('Le classement de cette vague est déjà publié : la note ne peut plus changer');
    }
    const resultat = demande.noter(parrainMembreId, notes, maintenant);
    if (!resultat.succes) throw new BadRequestException(resultat.erreur);
    return this.notes.sauvegarder(demande);
  }

  /** La demande qui concerne ce membre dans cette vague (pour lui montrer où en est sa note). */
  demandeDe(participationId: string): Promise<NoteParrainTontine | null> {
    return this.notes.trouverParParticipation(participationId);
  }

  async nom(membreId: string): Promise<string> {
    return (await this.membres.trouverParId(membreId))?.nomComplet ?? 'un membre';
  }
}
