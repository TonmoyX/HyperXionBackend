import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { RawResponse } from '../common/decorators/raw-response.decorator';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { DocumentsService } from './documents.service';
import { CreateDocumentDto, DocumentAdminQueryDto, DocumentPublicQueryDto, UpdateDocumentDto } from './dto/document.dto';

@ApiTags('public: documents')
@Controller('documents')
export class DocumentsPublicController {
  constructor(private readonly docs: DocumentsService) {}

  @Get()
  list(@Query() q: DocumentPublicQueryDto) {
    return this.docs.publicList(q);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.docs.publicGet(slug);
  }

  /** Open access: counts the download, then redirects to the PDF. */
  @Get(':slug/download')
  @RawResponse()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async download(@Param('slug') slug: string, @Req() req: Request, @Res() res: Response) {
    // HEAD requests (link checkers, previews) resolve the file without counting a download.
    const url = await this.docs.download(slug, req.method === 'GET');
    res.redirect(302, url);
  }
}

@ApiTags('admin: documents')
@Controller('admin/documents')
@AdminRoute(PERMISSIONS.CONTENT_MANAGE)
export class DocumentsAdminController {
  constructor(private readonly docs: DocumentsService) {}

  @Get()
  list(@Query() q: DocumentAdminQueryDto) {
    return this.docs.adminList(q);
  }

  @Get('topics')
  topics(@Query('collection') collection?: string) {
    return this.docs.topics(collection && /^[a-z0-9-]{1,60}$/.test(collection) ? collection : 'rocket-science');
  }

  @Post()
  create(@Body() dto: CreateDocumentDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.docs.create(dto, admin.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.docs.adminGet(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDocumentDto) {
    return this.docs.update(id, dto);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto) {
    return this.docs.setStatus(id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.docs.setStatus(id, 'draft');
  }

  @Post(':id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.docs.setStatus(id, 'archived');
  }
}
