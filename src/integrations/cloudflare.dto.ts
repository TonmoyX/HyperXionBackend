import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class BackupSettingsDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
  @ApiPropertyOptional({ enum: ['daily', 'weekly'] }) @IsOptional() @IsIn(['daily', 'weekly']) schedule?: 'daily' | 'weekly';
  @ApiPropertyOptional({ description: 'How many backups to keep' }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(365) retention?: number;
  @ApiPropertyOptional({ description: 'Optional separate (private) bucket for backups; empty = media bucket' })
  @IsOptional()
  @Matches(/^$|^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, { message: 'Bucket names use 3–63 lowercase letters, digits and hyphens' })
  bucket?: string;
}

export class UpdateCloudflareDto {
  @ApiPropertyOptional({ description: '32-character Cloudflare account ID' })
  @IsOptional()
  @Matches(/^[a-f0-9]{32}$/i, { message: 'Account ID is the 32-character hex ID shown in the Cloudflare dashboard' })
  accountId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, { message: 'Bucket names use 3–63 lowercase letters, digits and hyphens' })
  bucket?: string;

  @ApiPropertyOptional({ description: 'R2 API token Access Key ID' })
  @IsOptional()
  @Matches(/^[A-Za-z0-9]{16,128}$/, { message: 'Access Key ID looks invalid' })
  accessKeyId?: string;

  @ApiPropertyOptional({ description: 'R2 API token Secret Access Key (write-only, stored encrypted)' })
  @IsOptional()
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  @Matches(/^\S+$/, { message: 'Secret must not contain spaces' })
  secretAccessKey?: string;

  @ApiPropertyOptional({ description: 'Public URL that serves the bucket (r2.dev subdomain or a custom domain)', example: 'https://media.hyperxion.com' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  publicBaseUrl?: string;

  @ApiPropertyOptional({ type: BackupSettingsDto }) @IsOptional() @ValidateNested() @Type(() => BackupSettingsDto) backup?: BackupSettingsDto;
}

export class MigrateMediaDto {
  @ApiPropertyOptional({ enum: ['to-r2', 'to-local'] }) @IsIn(['to-r2', 'to-local']) direction: 'to-r2' | 'to-local';
  @ApiPropertyOptional({ description: 'Delete each file from the source after it is verified at the destination' }) @IsOptional() @IsBoolean() deleteSource?: boolean;
}
