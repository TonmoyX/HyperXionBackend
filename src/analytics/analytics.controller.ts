import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import { AnalyticsService } from './analytics.service';
import { HealthService } from '../health/health.service';

@ApiTags('admin: dashboard & analytics')
@Controller('admin')
@AdminRoute(PERMISSIONS.ANALYTICS_VIEW)
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly health: HealthService,
  ) {}

  @Get('dashboard')
  dashboard() {
    return this.analytics.dashboard();
  }

  @Get('dashboard/activity')
  activity(@Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number) {
    return this.analytics.activity(limit);
  }

  @Get('analytics')
  stats(@Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number) {
    return this.analytics.analytics(days);
  }

  @Get('system/health')
  systemHealth() {
    return this.health.check();
  }
}
