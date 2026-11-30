import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { QuizDifficulty, QuizQuestionType } from '@prisma/client';
import { AdminListQueryDto, ListQueryDto } from '../../common/dto/list-query.dto';
import { OptionalSlug, OptionalText } from '../../common/dto/validators';

const DIFFICULTIES = Object.values(QuizDifficulty);
const QTYPES = Object.values(QuizQuestionType);

export class CreateQuizCategoryDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @OptionalSlug() slug?: string;
  @OptionalText(500) description?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
export class UpdateQuizCategoryDto extends PartialType(CreateQuizCategoryDto) {}

export class CreateQuizDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @OptionalSlug() slug?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string | null;
  @OptionalText(600) summary?: string;
  @OptionalText(20000) descriptionMd?: string;
  @ApiPropertyOptional({ enum: DIFFICULTIES }) @IsOptional() @IsIn(DIFFICULTIES) difficulty?: QuizDifficulty;
  @ApiPropertyOptional({ description: 'Seconds; null = no limit' }) @IsOptional() @Type(() => Number) @IsInt() @Min(10) @Max(86400) timeLimitSeconds?: number | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) passingPercentage?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) maxAttemptsPerUser?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() showExplanations?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() availableFrom?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() availableUntil?: string | null;
}
export class UpdateQuizDto extends PartialType(CreateQuizDto) {}

export class CreateOptionDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(500) optionText: string;
  @ApiProperty() @IsBoolean() isCorrect: boolean;
  @ApiPropertyOptional() @IsOptional() @IsUUID() mediaAssetId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}
export class UpdateOptionDto extends PartialType(CreateOptionDto) {}

export class CreateQuestionDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(5000) questionTextMd: string;
  @ApiProperty({ enum: QTYPES }) @IsIn(QTYPES) questionType: QuizQuestionType;
  @OptionalText(10000) explanationMd?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) points?: number;
  @ApiPropertyOptional() @IsOptional() @IsUUID() mediaAssetId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isRequired?: boolean;

  @ApiPropertyOptional({ type: [CreateOptionDto], description: 'Options created together with the question' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => CreateOptionDto)
  options?: CreateOptionDto[];
}
export class UpdateQuestionDto extends PartialType(OmitType(CreateQuestionDto, ['options'] as const)) {}

export class AddOptionsDto {
  @ApiProperty({ type: [CreateOptionDto] })
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => CreateOptionDto)
  options: CreateOptionDto[];
}

export class ReorderDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(500) @IsUUID('all', { each: true }) ids: string[];
}

export class QuizAdminQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
}

export class QuizPublicQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ description: 'Category slug' }) @IsOptional() @IsString() @MaxLength(120) category?: string;
  @ApiPropertyOptional({ enum: DIFFICULTIES }) @IsOptional() @IsIn(DIFFICULTIES) difficulty?: QuizDifficulty;
}
