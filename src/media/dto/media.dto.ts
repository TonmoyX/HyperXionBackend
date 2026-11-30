import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUrl, Max, MaxLength, Min } from 'class-validator';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { ALLOWED_MEDIA } from '../media-rules';

export class CreateUploadUrlDto {
  @ApiProperty({ example: 'mars-hubble.jpg' })
  @IsString()
  @MaxLength(255)
  filename: string;

  @ApiProperty({ enum: Object.keys(ALLOWED_MEDIA) })
  @IsIn(Object.keys(ALLOWED_MEDIA))
  mimeType: string;

  @ApiProperty({ example: 524288 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(300 * 1024 * 1024)
  byteSize: number;

  @ApiPropertyOptional({ description: 'Intended use, e.g. planet-cover, mission-gallery' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  intendedUse?: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) altText?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) caption?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) credit?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) license?: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(500) sourceUrl?: string;
}

export class UpdateMediaDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) altText?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) caption?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) credit?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) license?: string;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(500) sourceUrl?: string;
}

export class MediaQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ['image', 'video', 'document'] })
  @IsOptional()
  @IsIn(['image', 'video', 'document', 'audio'])
  kind?: 'image' | 'video' | 'document' | 'audio';

  @ApiPropertyOptional({ enum: ['pending', 'processing', 'ready', 'failed', 'archived'] })
  @IsOptional()
  @IsIn(['pending', 'processing', 'ready', 'failed', 'archived'])
  status?: 'pending' | 'processing' | 'ready' | 'failed' | 'archived';
}
