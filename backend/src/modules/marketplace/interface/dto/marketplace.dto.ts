import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CATEGORIES_MARKETPLACE } from '../../domaine/marketplace';

export class EnregistrerBoutiqueDto {
  @ApiProperty({ example: 'Beauté Nadia' })
  @IsString()
  @MaxLength(80)
  name: string;

  @ApiProperty({ example: 'Soins du visage et du corps, cosmétiques naturels.' })
  @IsString()
  @MaxLength(2000)
  description: string;

  @ApiProperty({ example: 'Douala' })
  @IsString()
  @MaxLength(80)
  city: string;

  @ApiProperty({ example: 'Cameroun' })
  @IsString()
  @MaxLength(80)
  country: string;

  @ApiProperty({ example: ['mode', 'sante'], enum: CATEGORIES_MARKETPLACE, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @IsIn(CATEGORIES_MARKETPLACE, { each: true })
  categories: string[];

  @ApiPropertyOptional({ example: '+237699001122', description: 'Vide = numéro de connexion du membre' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  whatsapp?: string;

  @ApiPropertyOptional({ description: 'URL renvoyée par POST /fichiers' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string | null;

  @ApiPropertyOptional({ description: 'URL renvoyée par POST /fichiers' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverUrl?: string | null;
}

export class ArticleDto {
  @ApiProperty({ example: 'Miel de forêt 1 kg' })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ example: 'Miel naturel récolté en forêt, sans additif.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  text?: string;

  @ApiProperty({ example: 'alimentation', enum: CATEGORIES_MARKETPLACE })
  @IsIn(CATEGORIES_MARKETPLACE)
  category: string;

  @ApiProperty({ example: 6000, description: 'Prix en FCFA, avant remise' })
  @IsInt()
  @Min(0)
  price: number;

  @ApiPropertyOptional({ example: 10, description: 'Remise en %, 0 à 90' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  promo?: number;

  @ApiPropertyOptional({ example: 30, description: 'Unités disponibles ; null = sans stock (service, formation)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number | null;

  @ApiPropertyOptional({ description: 'URL renvoyée par POST /fichiers' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string | null;

  @ApiPropertyOptional({ example: true, description: 'false = article retiré du catalogue sans être supprimé' })
  @IsOptional()
  @IsBoolean()
  visible?: boolean;
}

export class ModifierArticleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  text?: string;

  @ApiPropertyOptional({ enum: CATEGORIES_MARKETPLACE })
  @IsOptional()
  @IsIn(CATEGORIES_MARKETPLACE)
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(90)
  promo?: number;

  @ApiPropertyOptional({ description: 'null = sans stock' })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  visible?: boolean;
}

export class LaisserAvisDto {
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({ example: 'Produits de qualité, vendeur sérieux.' })
  @IsString()
  @MaxLength(1000)
  text: string;
}

export class ContacterVendeurDto {
  @ApiProperty({ example: 'Bonjour, le miel de forêt est-il disponible ?' })
  @IsString()
  @MaxLength(2000)
  message: string;

  @ApiPropertyOptional({ description: "L'article concerné, s'il y en a un" })
  @IsOptional()
  @IsUUID()
  productId?: string;
}

export class ModererBoutiqueDto {
  @ApiPropertyOptional({ description: 'Badge « Vérifiée »' })
  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @ApiPropertyOptional({ description: 'false = boutique retirée du catalogue' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
