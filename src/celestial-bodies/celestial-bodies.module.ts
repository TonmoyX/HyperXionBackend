import { Module } from '@nestjs/common';
import { CelestialBodiesService } from './celestial-bodies.service';
import { CelestialBodiesAdminController, CelestialBodiesPublicController } from './celestial-bodies.controller';

@Module({ controllers: [CelestialBodiesPublicController, CelestialBodiesAdminController], providers: [CelestialBodiesService] })
export class CelestialBodiesModule {}
