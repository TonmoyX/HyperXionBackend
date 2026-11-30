import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { CelestialBodiesService } from './celestial-bodies.service';
import {
  AttachBodyMediaDto,
  BodyAdminQueryDto,
  BodyPublicQueryDto,
  CreateCelestialBodyDto,
  PublishDto,
  UpdateCelestialBodyDto,
} from './dto/celestial-body.dto';

@ApiTags('public: solar system')
@Controller()
export class CelestialBodiesPublicController {
  constructor(private readonly bodies: CelestialBodiesService) {}

  @Get('celestial-bodies')
  list(@Query() q: BodyPublicQueryDto) {
    return this.bodies.publicList(q);
  }

  @Get('celestial-bodies/:slug')
  get(@Param('slug') slug: string) {
    return this.bodies.publicGet(slug);
  }

  @Get('solar-system')
  solarSystem() {
    return this.bodies.solarSystem();
  }
}

@ApiTags('admin: celestial bodies')
@Controller('admin/celestial-bodies')
export class CelestialBodiesAdminController {
  constructor(private readonly bodies: CelestialBodiesService) {}

  @Get()
  @AdminRoute(PERMISSIONS.PLANETS_UPDATE)
  list(@Query() q: BodyAdminQueryDto) {
    return this.bodies.adminList(q);
  }

  @Post()
  @AdminRoute(PERMISSIONS.PLANETS_CREATE)
  create(@Body() dto: CreateCelestialBodyDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.bodies.create(dto, admin.id);
  }

  @Get(':id')
  @AdminRoute(PERMISSIONS.PLANETS_UPDATE)
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.bodies.adminGet(id);
  }

  @Patch(':id')
  @AdminRoute(PERMISSIONS.PLANETS_UPDATE)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCelestialBodyDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.bodies.update(id, dto, admin.id);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.PLANETS_PUBLISH)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.bodies.publish(id, admin.id, dto.publishAt ? new Date(dto.publishAt) : undefined);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.PLANETS_PUBLISH)
  unpublish(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.bodies.unpublish(id, admin.id);
  }

  @Post(':id/archive')
  @HttpCode(200)
  @AdminRoute(PERMISSIONS.PLANETS_PUBLISH)
  archive(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.bodies.archive(id, admin.id);
  }

  @Post(':id/media')
  @AdminRoute(PERMISSIONS.PLANETS_UPDATE)
  attach(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AttachBodyMediaDto) {
    return this.bodies.attachMedia(id, dto);
  }

  @Delete(':id/media/:mediaId')
  @AdminRoute(PERMISSIONS.PLANETS_UPDATE)
  detach(@Param('id', ParseUUIDPipe) id: string, @Param('mediaId', ParseUUIDPipe) mediaId: string) {
    return this.bodies.detachMedia(id, mediaId);
  }
}
