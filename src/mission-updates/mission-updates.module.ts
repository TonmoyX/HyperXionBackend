import { Module } from '@nestjs/common';
import { MissionUpdatesService } from './mission-updates.service';
import { MissionUpdatesAdminController, MissionUpdatesPublicController } from './mission-updates.controller';

@Module({ controllers: [MissionUpdatesPublicController, MissionUpdatesAdminController], providers: [MissionUpdatesService] })
export class MissionUpdatesModule {}
