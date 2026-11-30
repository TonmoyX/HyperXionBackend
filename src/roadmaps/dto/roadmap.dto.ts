import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { RoadmapStatus } from '@prisma/client';
import { OptionalText } from '../../common/dto/validators';

const STATUSES = Object.values(RoadmapStatus);

export class CreateRoadmapItemDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalText(20000) descriptionMd?: string;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: RoadmapStatus;
  @ApiPropertyOptional({ minimum: 0, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) progressPercent?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() plannedStartDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() targetDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublic?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}
export class UpdateRoadmapItemDto extends PartialType(CreateRoadmapItemDto) {}

export class CreateMilestoneDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalText(3000) description?: string;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: RoadmapStatus;
  @ApiPropertyOptional() @IsOptional() @IsDateString() targetDate?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublic?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}
export class UpdateMilestoneDto extends PartialType(CreateMilestoneDto) {}
