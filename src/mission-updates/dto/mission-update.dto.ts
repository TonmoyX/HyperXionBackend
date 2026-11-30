import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { UpdateType } from '@prisma/client';
import { OptionalText } from '../../common/dto/validators';
import { AdminListQueryDto } from '../../common/dto/list-query.dto';

const TYPES = Object.values(UpdateType);

export class CreateMissionUpdateDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalText(600) summary?: string;
  @OptionalText(50000) contentMd?: string;
  @ApiPropertyOptional({ enum: TYPES }) @IsOptional() @IsIn(TYPES) updateType?: UpdateType;
  @ApiPropertyOptional({ example: '2026-11-20' }) @IsOptional() @IsDateString() eventDate?: string | null;
}

export class UpdateMissionUpdateDto extends PartialType(CreateMissionUpdateDto) {}
export class MissionUpdateAdminQueryDto extends AdminListQueryDto {}
