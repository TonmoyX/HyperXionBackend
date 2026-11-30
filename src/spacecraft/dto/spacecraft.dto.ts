import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateNested } from 'class-validator';
import { SpacecraftStatus, SpacecraftType } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText, QueryBoolean } from '../../common/dto/validators';
import { ScientificSourceDto } from '../../celestial-bodies/dto/celestial-body.dto';

const TYPES = Object.values(SpacecraftType);
const STATUSES = Object.values(SpacecraftStatus);

export class SpecDto {
  @ApiProperty({ example: 'Primary mirror' }) @IsString() @IsNotEmpty() @MaxLength(80) label: string;
  @ApiProperty({ example: '6.5 m' }) @IsString() @IsNotEmpty() @MaxLength(160) value: string;
}

export class CreateSpacecraftDto {
  @ApiProperty({ example: 'James Webb Space Telescope' }) @IsString() @IsNotEmpty() @MaxLength(160) name: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional({ enum: TYPES }) @IsOptional() @IsIn(TYPES) spacecraftType?: SpacecraftType;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) missionStatus?: SpacecraftStatus;
  @OptionalText(200) operator?: string;
  @OptionalText(160) destination?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() missionId?: string | null;
  @OptionalText(500) shortDescription?: string;
  @OptionalText(50000) descriptionMd?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() launchDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string | null;
  @OptionalText(120) launchVehicle?: string;
  @ApiPropertyOptional({ description: 'kilograms' }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) massKg?: number | null;
  @OptionalText(160) powerSource?: string;

  @ApiPropertyOptional({ type: [SpecDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => SpecDto)
  specs?: SpecDto[];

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

export class UpdateSpacecraftDto extends PartialType(CreateSpacecraftDto) {}

export class AttachSpacecraftMediaDto {
  @ApiProperty() @IsUUID() mediaAssetId: string;
  @ApiProperty({ enum: ['cover', 'thumbnail', 'gallery'] }) @IsIn(['cover', 'thumbnail', 'gallery']) role: 'cover' | 'thumbnail' | 'gallery';
  @OptionalText(500) caption?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class SpacecraftAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: TYPES }) @IsOptional() @IsIn(TYPES) spacecraftType?: SpacecraftType;
}

export class SpacecraftPublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: TYPES }) @IsOptional() @IsIn(TYPES) type?: SpacecraftType;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: SpacecraftStatus;
  @QueryBoolean() featured?: boolean;
}
