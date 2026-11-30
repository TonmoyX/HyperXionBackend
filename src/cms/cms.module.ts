import { Module } from '@nestjs/common';
import { CmsService } from './cms.service';
import { CmsAdminController, CmsPublicController } from './cms.controller';

/** CMS + navigation + site settings (blueprint modules: cms/ and navigation/). */
@Module({ controllers: [CmsPublicController, CmsAdminController], providers: [CmsService], exports: [CmsService] })
export class CmsModule {}
