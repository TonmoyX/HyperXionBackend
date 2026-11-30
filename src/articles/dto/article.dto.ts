import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { ArticleKind } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText, QueryBoolean } from '../../common/dto/validators';

const KINDS = Object.values(ArticleKind);

export class CreateArticleDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) kind?: ArticleKind;
  @OptionalText(600) summary?: string;
  @OptionalText(100000) contentMd?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() coverMediaId?: string | null;
  @ApiPropertyOptional({ type: [String], description: 'Lowercase tags; use body/mission slugs to link related content' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @Matches(/^[a-z0-9-]{1,40}$/, { each: true })
  tags?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @OptionalText(160) seoTitle?: string;
  @OptionalText(320) seoDescription?: string;
}
export class UpdateArticleDto extends PartialType(CreateArticleDto) {}

export class ArticleAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) kind?: ArticleKind;
}

export class ArticlePublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: KINDS }) @IsOptional() @IsIn(KINDS) kind?: ArticleKind;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) tag?: string;
  @QueryBoolean() featured?: boolean;
}
