import { Global, Module } from '@nestjs/common';
import { MediaService } from './media.service';
import { LocalUploadController, MediaAdminController } from './media.controller';
import { StorageRegistry } from './storage/storage.registry';

@Global()
@Module({
  controllers: [MediaAdminController, LocalUploadController],
  providers: [
    MediaService,
    StorageRegistry,
  ],
  exports: [MediaService, StorageRegistry],
})
export class MediaModule {}
