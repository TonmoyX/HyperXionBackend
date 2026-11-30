import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, Matches, ValidateNested } from 'class-validator';

export class StartAttemptDto {
  @ApiPropertyOptional({ description: 'Anonymous visitor identifier used for attempt limits' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{8,64}$/)
  guestSessionId?: string;
}

export class AnswerDto {
  @ApiProperty() @IsUUID() questionId: string;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(12) @IsUUID('all', { each: true }) optionIds: string[];
}

export class SubmitAttemptDto {
  @ApiProperty({ type: [AnswerDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
}
