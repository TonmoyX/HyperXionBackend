import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PublishDto } from '../celestial-bodies/dto/celestial-body.dto';
import { MissionUpdatesService } from './mission-updates.service';
import { CreateMissionUpdateDto, MissionUpdateAdminQueryDto, UpdateMissionUpdateDto } from './dto/mission-update.dto';

@ApiTags('public: missions')
@Controller()
export class MissionUpdatesPublicController {
  constructor(private readonly updates: MissionUpdatesService) {}

  @Get('missions/:slug/updates')
  list(@Param('slug') slug: string, @Query() q: ListQueryDto) {
    return this.updates.publicForMission(slug, q);
  }

  @Get('mission-updates/latest')
  latest(@Query('limit', new DefaultValuePipe(6), ParseIntPipe) limit: number) {
    return this.updates.latest(limit);
  }
}

@ApiTags('admin: mission updates')
@Controller('admin')
@AdminRoute(PERMISSIONS.MISSIONS_MANAGE)
export class MissionUpdatesAdminController {
  constructor(private readonly updates: MissionUpdatesService) {}

  @Get('mission-updates')
  listAll(@Query() q: MissionUpdateAdminQueryDto) {
    return this.updates.adminList(q);
  }

  @Get('missions/:id/updates')
  list(@Param('id', ParseUUIDPipe) id: string, @Query() q: MissionUpdateAdminQueryDto) {
    return this.updates.adminListForMission(id, q);
  }

  @Post('missions/:id/updates')
  create(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateMissionUpdateDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.updates.create(id, dto, admin.id);
  }

  @Get('mission-updates/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.updates.adminGet(id);
  }

  @Patch('mission-updates/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMissionUpdateDto) {
    return this.updates.update(id, dto);
  }

  @Post('mission-updates/:id/publish')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto) {
    return this.updates.setStatus(id, 'published', dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post('mission-updates/:id/unpublish')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.updates.setStatus(id, 'draft');
  }

  @Post('mission-updates/:id/archive')
  @HttpCode(200)
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.updates.setStatus(id, 'archived');
  }
}
