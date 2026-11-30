import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { MissionsService } from './missions.service';
import { AttachMissionMediaDto, CreateMissionDto, MissionAdminQueryDto, MissionPublicQueryDto, UpdateMissionDto } from './dto/mission.dto';

@ApiTags('public: missions')
@Controller('missions')
export class MissionsPublicController {
  constructor(private readonly missions: MissionsService) {}

  @Get()
  list(@Query() q: MissionPublicQueryDto) {
    return this.missions.publicList(q);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.missions.publicGet(slug);
  }
}

@ApiTags('admin: missions')
@Controller('admin/missions')
@AdminRoute(PERMISSIONS.MISSIONS_MANAGE)
export class MissionsAdminController {
  constructor(private readonly missions: MissionsService) {}

  @Get()
  list(@Query() q: MissionAdminQueryDto) {
    return this.missions.adminList(q);
  }

  @Get('categories')
  categories() {
    return this.missions.categories();
  }

  @Post()
  create(@Body() dto: CreateMissionDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.missions.create(dto, admin.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.missions.adminGet(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMissionDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.missions.update(id, dto, admin.id);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.missions.setPublishing(id, admin.id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.missions.setPublishing(id, admin.id, 'draft');
  }

  @Post(':id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.missions.setPublishing(id, admin.id, 'archived');
  }

  @Post(':id/media')
  attach(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AttachMissionMediaDto) {
    return this.missions.attachMedia(id, dto);
  }

  @Delete(':id/media/:mediaId')
  detach(@Param('id', ParseUUIDPipe) id: string, @Param('mediaId', ParseUUIDPipe) mediaId: string) {
    return this.missions.detachMedia(id, mediaId);
  }
}
