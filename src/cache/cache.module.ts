import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service';
import { ContentEventsService } from './content-events.service';

@Global()
@Module({ providers: [CacheService, ContentEventsService], exports: [CacheService, ContentEventsService] })
export class CacheModule {}
