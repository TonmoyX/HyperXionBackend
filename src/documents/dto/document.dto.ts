import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { QuizDifficulty } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText, QueryBoolean } from '../../common/dto/validators';

const LEVELS = Object.values(QuizDifficulty);
const COLLECTION = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class CreateDocumentDto {
  @ApiProperty({ example: 'The Rocket Equation, Explained' }) @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional({ default: 'rocket-science' }) @IsOptional() @Matches(COLLECTION) @MaxLength(60) collection?: string;
  @ApiProperty({ description: 'Media asset id of the PDF (must be a ready application/pdf asset)' }) @IsUUID() fileMediaId: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() coverMediaId?: string | null;
  @OptionalText(800) summary?: string;
  @OptionalText(20000) descriptionMd?: string;
  @ApiPropertyOptional({ example: 'Propulsion' }) @IsOptional() @IsString() @MaxLength(80) topic?: string | null;
  @ApiPropertyOptional({ enum: LEVELS }) @IsOptional() @IsIn(LEVELS) level?: QuizDifficulty;
  @OptionalText(300) authors?: string;
  @OptionalText(200) publisher?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1600) @Max(2200) publishedYear?: number | null;
  @OptionalText(160) license?: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(500) sourceUrl?: string | null;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(20) @Matches(/^[a-z0-9-]{1,40}$/, { each: true }) tags?: string[];
  @OptionalText(160) seoTitle?: string;
  @OptionalText(320) seoDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}
export class UpdateDocumentDto extends PartialType(CreateDocumentDto) {}

export class DocumentAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional() @IsOptional() @Matches(COLLECTION) collection?: string;
}

export class DocumentPublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ default: 'rocket-science' }) @IsOptional() @Matches(COLLECTION) collection?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) topic?: string;
  @ApiPropertyOptional({ enum: LEVELS }) @IsOptional() @IsIn(LEVELS) level?: QuizDifficulty;
  @QueryBoolean() featured?: boolean;
}
