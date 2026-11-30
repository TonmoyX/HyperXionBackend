import { Module } from '@nestjs/common';
import { SpacecraftService } from './spacecraft.service';
import { SpacecraftAdminController, SpacecraftPublicController } from './spacecraft.controller';

@Module({ controllers: [SpacecraftPublicController, SpacecraftAdminController], providers: [SpacecraftService] })
export class SpacecraftModule {}
