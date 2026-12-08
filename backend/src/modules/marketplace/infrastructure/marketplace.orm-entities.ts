import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'marketplace_boutiques' })
export class BoutiqueOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80 })
  slug: string;

  /** Un membre n'a qu'une boutique. */
  @Index({ unique: true })
  @Column({ name: 'proprietaire_id', type: 'uuid' })
  proprietaireId: string;

  @Column({ type: 'varchar', length: 80 })
  nom: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar' })
  ville: string;

  @Column({ type: 'varchar' })
  pays: string;

  @Column({ type: 'text', array: true, default: '{}' })
  categories: string[];

  @Column({ type: 'varchar', nullable: true })
  whatsapp: string | null;

  @Column({ name: 'logo_url', type: 'varchar', nullable: true })
  logoUrl: string | null;

  @Column({ name: 'couverture_url', type: 'varchar', nullable: true })
  couvertureUrl: string | null;

  @Column({ type: 'boolean', default: false })
  verifiee: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'cree_le' })
  creeLe: Date;
}

@Entity({ name: 'marketplace_articles' })
export class ArticleOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'boutique_id', type: 'uuid' })
  boutiqueId: string;

  @Column({ type: 'varchar' })
  categorie: string;

  @Column({ type: 'varchar', length: 120 })
  nom: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'integer' })
  prix: number;

  @Column({ type: 'integer', default: 0 })
  remise: number;

  @Column({ type: 'integer', nullable: true })
  stock: number | null;

  @Column({ name: 'photo_url', type: 'varchar', nullable: true })
  photoUrl: string | null;

  @Column({ type: 'boolean', default: true })
  visible: boolean;

  @CreateDateColumn({ name: 'cree_le' })
  creeLe: Date;
}

@Entity({ name: 'marketplace_avis' })
@Index(['boutiqueId', 'auteurId'], { unique: true })
export class AvisOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'boutique_id', type: 'uuid' })
  boutiqueId: string;

  @Column({ name: 'auteur_id', type: 'uuid' })
  auteurId: string;

  @Column({ name: 'auteur_nom', type: 'varchar' })
  auteurNom: string;

  @Column({ type: 'smallint' })
  note: number;

  @Column({ type: 'text' })
  commentaire: string;

  @CreateDateColumn({ name: 'cree_le' })
  creeLe: Date;
}

@Entity({ name: 'marketplace_messages' })
export class MessageVendeurOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'boutique_id', type: 'uuid' })
  boutiqueId: string;

  @Column({ name: 'expediteur_id', type: 'uuid' })
  expediteurId: string;

  @Column({ name: 'expediteur_nom', type: 'varchar' })
  expediteurNom: string;

  @Column({ name: 'expediteur_telephone', type: 'varchar', nullable: true })
  expediteurTelephone: string | null;

  @Column({ name: 'article_id', type: 'uuid', nullable: true })
  articleId: string | null;

  @Column({ name: 'article_nom', type: 'varchar', nullable: true })
  articleNom: string | null;

  @Column({ type: 'text' })
  message: string;

  @CreateDateColumn({ name: 'cree_le' })
  creeLe: Date;
}

export const ENTITES_MARKETPLACE = [BoutiqueOrmEntity, ArticleOrmEntity, AvisOrmEntity, MessageVendeurOrmEntity];
