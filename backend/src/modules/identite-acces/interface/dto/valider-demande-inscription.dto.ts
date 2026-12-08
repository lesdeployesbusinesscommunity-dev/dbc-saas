import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ValiderDemandeInscriptionDto {
  @ApiProperty({ example: 'motdepasse-temporaire-123', minLength: 8 })
  @IsString()
  @MinLength(8)
  temporaryPassword: string;

  @ApiPropertyOptional({
    example: 'DBC-0234-DE-7604',
    description: 'Matricule choisi par l’admin (lettres, chiffres, tirets). Absent ou vide = matricule automatique.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  membershipNumber?: string;
}
