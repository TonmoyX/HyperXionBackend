import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { MissionStatus, MissionType } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText, QueryBoolean } from '../../common/dto/validators';

const STATUSES = Object.values(MissionStatus);
const TYPES = Object.values(MissionType);

export class CreateMissionDto {
  @ApiProperty({ example: 'HX-ARES-01' })
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{1,39}$/, { message: 'missionCode must be 2-40 uppercase letters, digits or hyphens' })
  missionCode: string;

  @ApiProperty({ example: 'Ares Surface Survey' }) @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional({ enum: TYPES, description: 'How the mission must be presented (real, historical, conceptual…)' })
  @IsOptional()
  @IsIn(TYPES)
  missionType?: MissionType;
  @OptionalText(200) organization?: string;
  @OptionalText(80) category?: string;
  @OptionalText(120) destination?: string;
  @OptionalText(600) summary?: string;
  @OptionalText(50000) descriptionMd?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(400, { each: true })
  objectives?: string[];

  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) operationalStatus?: MissionStatus;
  @ApiPropertyOptional({ minimum: 0, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) progressPercent?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() plannedStartDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() launchDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() targetCompletionDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() completionDate?: string | null;
  @OptionalText(160) seoTitle?: string;
  @OptionalText(320) seoDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class UpdateMissionDto extends PartialType(CreateMissionDto) {}

export class AttachMissionMediaDto {
  @ApiProperty() @IsUUID() mediaAssetId: string;
  @ApiProperty({ enum: ['cover', 'thumbnail', 'gallery'] }) @IsIn(['cover', 'thumbnail', 'gallery']) role: 'cover' | 'thumbnail' | 'gallery';
  @OptionalText(500) caption?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class MissionAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) operationalStatus?: MissionStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) category?: string;
}

export class MissionPublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: MissionStatus;
  @ApiPropertyOptional({ enum: TYPES }) @IsOptional() @IsIn(TYPES) missionType?: MissionType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) category?: string;
  @QueryBoolean() featured?: boolean;
}
