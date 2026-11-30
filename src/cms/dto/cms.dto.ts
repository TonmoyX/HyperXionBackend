import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';
import { OptionalSlug, OptionalText } from '../../common/dto/validators';
import { SECTION_KEYS } from '../blocks';

export class SectionInputDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty({ enum: SECTION_KEYS }) @IsIn(SECTION_KEYS) sectionKey: string;
  @ApiProperty({ type: Object }) @IsObject() contentJson: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isEnabled?: boolean;
}

export class CreatePageDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(160) title: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional({ enum: ['standard', 'home', 'legal', 'landing'] }) @IsOptional() @IsIn(['standard', 'home', 'legal', 'landing']) pageType?: string;
  @OptionalText(160) seoTitle?: string;
  @OptionalText(320) seoDescription?: string;

  @ApiPropertyOptional({ type: [SectionInputDto], description: 'Full ordered list of sections (replaces existing)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => SectionInputDto)
  sections?: SectionInputDto[];
}
export class UpdatePageDto extends PartialType(CreatePageDto) {}

export class CreateNavItemDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(60) label: string;
  @ApiProperty({ example: '/missions' }) @IsString() @IsNotEmpty() @MaxLength(500) href: string;
  @ApiPropertyOptional({ enum: ['header', 'footer'] }) @IsOptional() @IsIn(['header', 'footer']) location?: 'header' | 'footer';
  @ApiPropertyOptional() @IsOptional() @IsUUID() parentId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isExternal?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isEnabled?: boolean;
}
export class UpdateNavItemDto extends PartialType(CreateNavItemDto) {}

export class UpdateSettingsDto {
  @ApiProperty({ type: Object, description: 'Map of setting key → value, e.g. { "site.announcement": { ... } }' })
  @IsObject()
  values: Record<string, unknown>;
}
