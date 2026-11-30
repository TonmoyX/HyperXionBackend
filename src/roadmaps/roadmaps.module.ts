import { Module } from '@nestjs/common';
import { RoadmapsService } from './roadmaps.service';
import { RoadmapsAdminController, RoadmapsPublicController } from './roadmaps.controller';

/** Roadmap items and mission milestones (blueprint modules: roadmaps/ + milestones/). */
@Module({ controllers: [RoadmapsPublicController, RoadmapsAdminController], providers: [RoadmapsService] })
export class RoadmapsModule {}
