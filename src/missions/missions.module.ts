import { Global, Module } from '@nestjs/common';
import { MissionsService } from './missions.service';
import { MissionsAdminController, MissionsPublicController } from './missions.controller';

@Global()
@Module({ controllers: [MissionsPublicController, MissionsAdminController], providers: [MissionsService], exports: [MissionsService] })
export class MissionsModule {}
