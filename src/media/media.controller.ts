import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { ApiTags, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { AppError } from '../common/http/app-error';
import { MediaService } from './media.service';
import { CreateUploadUrlDto, MediaQueryDto, UpdateMediaDto } from './dto/media.dto';
import { LocalStorageProvider } from './storage/local.storage';
import { HttpStatus } from '@nestjs/common';

@ApiTags('admin: media')
@Controller('admin/media')
@AdminRoute(PERMISSIONS.MEDIA_UPLOAD)
export class MediaAdminController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list(@Query() q: MediaQueryDto) {
    return this.media.list(q);
  }

  @Post('upload-url')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  createUploadUrl(@Body() dto: CreateUploadUrlDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.media.createUploadUrl(dto, admin.id);
  }

  @Post(':id/complete')
  @HttpCode(200)
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.media.completeUpload(id, admin.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.get(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMediaDto) {
    return this.media.update(id, dto);
  }

  @Delete(':id')
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.archive(id);
  }

  /** Irreversible: removes the record and all stored objects. Refused while the media is in use. */
  @Delete(':id/permanent')
  @AdminRoute(PERMISSIONS.MEDIA_DELETE)
  deletePermanently(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.deletePermanently(id);
  }
}

/**
 * Receives PUT uploads for the local storage provider (development). Authorization is the
 * HMAC-signed, short-lived token itself — equivalent to an S3 pre-signed URL.
 */
@Controller('media')
export class LocalUploadController {
  constructor(private readonly media: MediaService) {}

  @Put('local-upload/:token')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  async upload(@Param('token') token: string, @Req() req: Request) {
    const claims = LocalStorageProvider.verifyUploadToken(token);
    if (!claims) throw new AppError('UPLOAD_INVALID', 'Upload URL is invalid or expired.', HttpStatus.FORBIDDEN);
    const body = req.body;
    if (!Buffer.isBuffer(body)) throw new AppError('UPLOAD_INVALID', 'Expected a binary request body.', HttpStatus.UNPROCESSABLE_ENTITY);
    await this.media.receiveLocalUpload(claims, body, req.header('content-type'));
    return { uploaded: true };
  }
}
