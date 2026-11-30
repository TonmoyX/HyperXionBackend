import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { BodyType } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText, QueryBoolean } from '../../common/dto/validators';

const BODY_TYPES = Object.values(BodyType);

export class ScientificSourceDto {
  @ApiProperty({ example: 'NASA Mars Fact Sheet' }) @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(500) url?: string;
  @ApiPropertyOptional({ example: 'NASA' }) @IsOptional() @IsString() @MaxLength(120) publisher?: string;
  @ApiPropertyOptional({ example: '2024-05-01' }) @IsOptional() @IsString() @MaxLength(40) accessedAt?: string;
}

export class CreateCelestialBodyDto {
  @ApiProperty({ example: 'Mars' }) @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @OptionalSlug() slug?: string;
  @ApiProperty({ enum: BODY_TYPES }) @IsIn(BODY_TYPES) bodyType: BodyType;
  @ApiPropertyOptional() @IsOptional() @IsUUID() parentBodyId?: string | null;
  @OptionalText(500) shortDescription?: string;
  @OptionalText(50000) descriptionMd?: string;

  // Scientific data — explicit units in field names.
  @ApiPropertyOptional({ description: 'kilometres' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) diameterKm?: number | null;
  @ApiPropertyOptional({ description: 'kilograms; may be very large, send as string to keep precision', example: '6.4171e23' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  massKg?: string | null;
  @ApiPropertyOptional({ description: 'kilometres' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) meanDistanceFromSunKm?: number | null;
  @ApiPropertyOptional({ description: 'kilometres' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) meanDistanceFromParentKm?: number | null;
  @ApiPropertyOptional({ description: 'Earth days' }) @IsOptional() @Type(() => Number) @IsNumber() orbitalPeriodDays?: number | null;
  @ApiPropertyOptional({ description: 'hours; negative = retrograde' }) @IsOptional() @Type(() => Number) @IsNumber() rotationPeriodHours?: number | null;
  @ApiPropertyOptional({ description: 'm/s²' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) gravityMS2?: number | null;
  @ApiPropertyOptional({ description: '°C' }) @IsOptional() @Type(() => Number) @IsNumber() meanTemperatureC?: number | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) numberOfMoons?: number | null;
  @ApiPropertyOptional({ description: 'false for objects outside the Solar System (other stars, black holes)' }) @IsOptional() @IsBoolean() isSolarSystem?: boolean;
  @ApiPropertyOptional({ description: 'light-years' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) distanceFromEarthLy?: number | null;
  @ApiPropertyOptional({ description: 'light-years (galaxies)' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) diameterLy?: number | null;
  @ApiPropertyOptional({ example: 'Supermassive black hole' }) @IsOptional() @IsString() @MaxLength(120) classification?: string | null;
  @ApiPropertyOptional({ example: 'Sagittarius' }) @IsOptional() @IsString() @MaxLength(80) constellation?: string | null;
  @ApiPropertyOptional({ example: 'M1–M2 Ia-ab' }) @IsOptional() @IsString() @MaxLength(40) spectralType?: string | null;
  @OptionalText(3000) atmosphereSummary?: string;
  @OptionalText(3000) compositionSummary?: string;
  @OptionalText(3000) discoveryInformation?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  interestingFacts?: string[];

  @ApiPropertyOptional({ type: [ScientificSourceDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ScientificSourceDto)
  scientificSources?: ScientificSourceDto[];

  @OptionalText(160) seoTitle?: string;
  @OptionalText(320) seoDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class UpdateCelestialBodyDto extends PartialType(CreateCelestialBodyDto) {}

export class PublishDto {
  @ApiPropertyOptional({ description: 'Optional future time to schedule publication (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  publishAt?: string;
}

export class AttachBodyMediaDto {
  @ApiProperty() @IsUUID() mediaAssetId: string;
  @ApiProperty({ enum: ['cover', 'thumbnail', 'gallery'] }) @IsIn(['cover', 'thumbnail', 'gallery']) role: 'cover' | 'thumbnail' | 'gallery';
  @OptionalText(300) altText?: string;
  @OptionalText(500) caption?: string;
  @OptionalText(200) credit?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class BodyAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: BODY_TYPES }) @IsOptional() @IsIn(BODY_TYPES) bodyType?: BodyType;
  @QueryBoolean() solarSystem?: boolean;
}

export class BodyPublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: BODY_TYPES }) @IsOptional() @IsIn(BODY_TYPES) bodyType?: BodyType;
  @QueryBoolean() featured?: boolean;
  @QueryBoolean() solarSystem?: boolean;
  @ApiPropertyOptional({ description: 'Parent body slug (e.g. "jupiter" to list its moons)' }) @IsOptional() @IsString() @MaxLength(120) parent?: string;
}
