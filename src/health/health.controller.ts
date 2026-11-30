import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { HealthService } from './health.service';

@ApiTags('system')
@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** Liveness + dependency readiness. Returns 503 when a dependency is down. */
  @Get()
  async check(@Res({ passthrough: true }) res: Response) {
    const result = await this.health.check();
    if (result.status !== 'ok') res.status(503);
    return { status: result.status, uptimeSeconds: result.uptimeSeconds, database: result.checks.database.ok, cache: result.checks.cache.ok, storage: result.checks.storage.ok };
  }
}
