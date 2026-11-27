import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TYPES_URGENCE, TypeUrgence } from '../../domaine/regles-garanties';
import { MOTIFS_RECLAMATION, MotifReclamation } from '../../domaine/reclamation-tontine';

class AvecNiveauDto {
  @ApiPropertyOptional({ example: 'batisseur', description: "Niveau de la vague ; par défaut, mon niveau d'adhésion" })
  @IsOptional()
  @IsString()
  levelCode?: string;
}

export class DeclarerUrgenceDto extends AvecNiveauDto {
  @ApiProperty({ enum: TYPES_URGENCE })
  @IsIn(TYPES_URGENCE)
  type: TypeUrgence;

  @ApiProperty({ example: "Achat d'un congélateur pour mon commerce (devis joint)" })
  @IsString()
  @MaxLength(2000)
  description: string;

  @ApiPropertyOptional({ example: '/fichiers/devis.pdf', description: 'Justificatif téléversé (devis, facture pro-forma...)' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  proofUrl?: string;
}

export class PoserVetoDto extends AvecNiveauDto {
  @ApiProperty({ description: 'Membre de ma vague sur qui je pose un veto' })
  @IsUUID()
  candidateMemberId: string;

  @ApiProperty({ description: 'Motif écrit, obligatoire : le Comité de Gouvernance juge de sa validité' })
  @IsString()
  @MaxLength(2000)
  reason: string;
}

/** Note du mentor-parrain (critère 5) : chaque qualité de 0 à 10. */
export class NoterFilleulDto {
  @ApiProperty({ minimum: 0, maximum: 10, description: 'Fiabilité' })
  @IsInt()
  @Min(0)
  @Max(10)
  reliability: number;

  @ApiProperty({ minimum: 0, maximum: 10, description: 'Engagement' })
  @IsInt()
  @Min(0)
  @Max(10)
  commitment: number;

  @ApiProperty({ minimum: 0, maximum: 10, description: "Esprit d'équipe" })
  @IsInt()
  @Min(0)
  @Max(10)
  teamwork: number;

  @ApiProperty({ minimum: 0, maximum: 10, description: 'Intégrité' })
  @IsInt()
  @Min(0)
  @Max(10)
  integrity: number;
}

export class ProposerEchangeDto extends AvecNiveauDto {
  @ApiProperty({ description: "Membre de ma vague avec qui j'échange mon rang" })
  @IsUUID()
  partnerMemberId: string;
}

export class RepondreEchangeDto {
  @ApiProperty()
  @IsBoolean()
  accept: boolean;
}

export class DemissionDto extends AvecNiveauDto {}

export class DeposerReclamationDto {
  @ApiProperty({ description: 'Cagnotte (tour) contestée' })
  @IsUUID()
  roundId: string;

  @ApiProperty({ enum: MOTIFS_RECLAMATION })
  @IsIn(MOTIFS_RECLAMATION)
  reason: MotifReclamation;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  description: string;
}

export class DeciderUrgenceDto {
  @ApiProperty({ enum: ['validee', 'rejetee'] })
  @IsIn(['validee', 'rejetee'])
  status: 'validee' | 'rejetee';
}

export class DeciderVetoDto {
  @ApiProperty({ enum: ['valide', 'rejete'] })
  @IsIn(['valide', 'rejete'])
  status: 'valide' | 'rejete';
}

export class DeciderEchangeDto {
  @ApiProperty()
  @IsBoolean()
  approve: boolean;
}

export class DeciderReclamationDto {
  @ApiProperty()
  @IsBoolean()
  accept: boolean;

  @ApiProperty({ example: "L'ordre publié au 1er mois a été respecté (journal d'audit)." })
  @IsString()
  @MaxLength(2000)
  decision: string;
}

export class IndemniteDto {
  @ApiProperty({ example: 1_000_000, description: "Indemnité versée par l'assurance (NSIA Tontines)" })
  @IsNumber()
  @Min(1)
  amount: number;
}

export class DesignerParrainDto {
  @ApiPropertyOptional({ description: 'Absent pour retirer le parrain du groupe' })
  @IsOptional()
  @IsUUID()
  memberId?: string;
}
