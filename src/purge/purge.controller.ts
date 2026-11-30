import { Controller, Delete, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminRoute } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import { AppError } from '../common/http/app-error';
import { PURGE_ENTITIES, PurgeService, type PurgeEntity } from './purge.service';

const entity = (e: string): PurgeEntity => {
  if (!(PURGE_ENTITIES as readonly string[]).includes(e)) throw AppError.notFound('Content type');
  return e as PurgeEntity;
};

@ApiTags('admin: permanent delete')
@Controller('admin/purge')
@AdminRoute(PERMISSIONS.DATA_DELETE)
export class PurgeController {
  constructor(private readonly purge: PurgeService) {}

  @Get(':entity/:id')
  preview(@Param('entity') e: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.purge.preview(entity(e), id);
  }

  /** ?keepMedia=true keeps images/files in the media library. */
  @Delete(':entity/:id')
  remove(@Param('entity') e: string, @Param('id', ParseUUIDPipe) id: string, @Query('keepMedia') keepMedia?: string) {
    return this.purge.purge(entity(e), id, { deleteMedia: keepMedia !== 'true' });
  }
}
