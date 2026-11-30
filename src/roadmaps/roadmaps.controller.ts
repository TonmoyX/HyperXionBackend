import { Body, Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import { RoadmapsService } from './roadmaps.service';
import { CreateMilestoneDto, CreateRoadmapItemDto, UpdateMilestoneDto, UpdateRoadmapItemDto } from './dto/roadmap.dto';

@ApiTags('public: missions')
@Controller()
export class RoadmapsPublicController {
  constructor(private readonly roadmaps: RoadmapsService) {}

  @Get('missions/:slug/roadmap')
  roadmap(@Param('slug') slug: string) {
    return this.roadmaps.publicRoadmap(slug);
  }

  @Get('missions/:slug/milestones')
  milestones(@Param('slug') slug: string) {
    return this.roadmaps.publicMilestones(slug);
  }

  @Get('roadmap/highlights')
  highlights(@Query('limit', new DefaultValuePipe(6), ParseIntPipe) limit: number) {
    return this.roadmaps.highlights(limit);
  }
}

@ApiTags('admin: roadmaps & milestones')
@Controller('admin')
@AdminRoute(PERMISSIONS.ROADMAP_MANAGE)
export class RoadmapsAdminController {
  constructor(private readonly roadmaps: RoadmapsService) {}

  @Get('missions/:id/roadmap')
  listRoadmap(@Param('id', ParseUUIDPipe) id: string) {
    return this.roadmaps.listRoadmap(id);
  }

  @Post('missions/:id/roadmap')
  createRoadmap(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateRoadmapItemDto) {
    return this.roadmaps.createRoadmap(id, dto);
  }

  @Patch('roadmap-items/:id')
  updateRoadmap(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoadmapItemDto) {
    return this.roadmaps.updateRoadmap(id, dto);
  }

  @Delete('roadmap-items/:id')
  deleteRoadmap(@Param('id', ParseUUIDPipe) id: string) {
    return this.roadmaps.deleteRoadmap(id);
  }

  @Get('missions/:id/milestones')
  listMilestones(@Param('id', ParseUUIDPipe) id: string) {
    return this.roadmaps.listMilestones(id);
  }

  @Post('missions/:id/milestones')
  createMilestone(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateMilestoneDto) {
    return this.roadmaps.createMilestone(id, dto);
  }

  @Patch('milestones/:id')
  updateMilestone(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMilestoneDto) {
    return this.roadmaps.updateMilestone(id, dto);
  }

  @Delete('milestones/:id')
  deleteMilestone(@Param('id', ParseUUIDPipe) id: string) {
    return this.roadmaps.deleteMilestone(id);
  }
}
