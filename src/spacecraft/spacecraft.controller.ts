import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { SpacecraftService } from './spacecraft.service';
import { AttachSpacecraftMediaDto, CreateSpacecraftDto, SpacecraftAdminQueryDto, SpacecraftPublicQueryDto, UpdateSpacecraftDto } from './dto/spacecraft.dto';

@ApiTags('public: spacecraft')
@Controller('spacecraft')
export class SpacecraftPublicController {
  constructor(private readonly craft: SpacecraftService) {}

  @Get()
  list(@Query() q: SpacecraftPublicQueryDto) {
    return this.craft.publicList(q);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.craft.publicGet(slug);
  }
}

@ApiTags('admin: spacecraft')
@Controller('admin/spacecraft')
@AdminRoute(PERMISSIONS.SPACECRAFT_MANAGE)
export class SpacecraftAdminController {
  constructor(private readonly craft: SpacecraftService) {}

  @Get()
  list(@Query() q: SpacecraftAdminQueryDto) {
    return this.craft.adminList(q);
  }

  @Post()
  create(@Body() dto: CreateSpacecraftDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.craft.create(dto, admin.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.craft.adminGet(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSpacecraftDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.craft.update(id, dto, admin.id);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.craft.setStatus(id, admin.id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.craft.setStatus(id, admin.id, 'draft');
  }

  @Post(':id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.craft.setStatus(id, admin.id, 'archived');
  }

  @Post(':id/media')
  attach(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AttachSpacecraftMediaDto) {
    return this.craft.attachMedia(id, dto);
  }

  @Delete(':id/media/:mediaId')
  detach(@Param('id', ParseUUIDPipe) id: string, @Param('mediaId', ParseUUIDPipe) mediaId: string) {
    return this.craft.detachMedia(id, mediaId);
  }
}
