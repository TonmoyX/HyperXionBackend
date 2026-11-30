import { Global, Module } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { RevalidationService } from './revalidation.service';

@Global()
@Module({ providers: [JobsService, RevalidationService], exports: [JobsService, RevalidationService] })
export class JobsModule {}
