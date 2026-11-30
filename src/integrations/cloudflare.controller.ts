import { Body, Controller, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminRoute, CurrentAdmin } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import type { AuthenticatedAdmin } from '../auth/session.types';
import { CloudflareService } from './cloudflare.service';
import { MigrateMediaDto, UpdateCloudflareDto } from './cloudflare.dto';

@ApiTags('admin: integrations')
@Controller('admin/integrations/cloudflare')
@AdminRoute(PERMISSIONS.INTEGRATIONS_MANAGE)
export class CloudflareController {
  constructor(private readonly cf: CloudflareService) {}

  @Get()
  status() {
    return this.cf.status();
  }

  @Patch()
  update(@Body() dto: UpdateCloudflareDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.update(dto, admin.id);
  }

  @Post('test')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  test(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.test(admin.id);
  }

  @Post('cors')
  @HttpCode(200)
  cors(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.configureCors(admin.id);
  }

  @Post('enable')
  @HttpCode(200)
  enable(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.setEnabled(true, admin.id);
  }

  @Post('disable')
  @HttpCode(200)
  disable(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.setEnabled(false, admin.id);
  }

  @Post('disconnect')
  @HttpCode(200)
  disconnect(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.disconnect(admin.id);
  }

  @Get('migration')
  migration() {
    return this.cf.migrationState();
  }

  @Post('migration')
  @HttpCode(200)
  migrate(@Body() dto: MigrateMediaDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.startMigration(dto, admin.id);
  }

  @Get('backups')
  backups() {
    return this.cf.listBackups();
  }

  @Post('backups')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  backupNow(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.runBackup('manual', admin.id);
  }

  @Get('backups/download')
  download(@Query('key') key: string, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.cf.backupDownloadUrl(key ?? '', admin.id);
  }
}
