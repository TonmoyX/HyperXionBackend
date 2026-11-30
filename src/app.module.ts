import { PurgeModule } from './purge/purge.module';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env';
import { PrismaModule } from './prisma/prisma.module';
import { requestContextMiddleware } from './common/context/request-context';
import { ResponseInterceptor } from './common/http/response.interceptor';
import { HttpExceptionFilter } from './common/http/http-exception.filter';
import { CacheModule } from './cache/cache.module';
import { JobsModule } from './jobs/jobs.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MediaModule } from './media/media.module';
import { CelestialBodiesModule } from './celestial-bodies/celestial-bodies.module';
import { MissionsModule } from './missions/missions.module';
import { MissionUpdatesModule } from './mission-updates/mission-updates.module';
import { RoadmapsModule } from './roadmaps/roadmaps.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { QuizAttemptsModule } from './quiz-attempts/quiz-attempts.module';
import { CmsModule } from './cms/cms.module';
import { ArticlesModule } from './articles/articles.module';
import { HealthModule } from './health/health.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SeoModule } from './seo/seo.controller';
import { SpacecraftModule } from './spacecraft/spacecraft.module';
import { DocumentsModule } from './documents/documents.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { SchedulerService } from './scheduler/scheduler.service';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: isTest ? 10_000 : 300 }]),
    PrismaModule,
    CacheModule,
    JobsModule,
    AuditLogsModule,
    AuthModule,
    UsersModule,
    MediaModule,
    CelestialBodiesModule,
    MissionsModule,
    MissionUpdatesModule,
    RoadmapsModule,
    QuizzesModule,
    QuizAttemptsModule,
    CmsModule,
    ArticlesModule,
    HealthModule,
    AnalyticsModule,
    SeoModule,
    SpacecraftModule,
    DocumentsModule,
    IntegrationsModule,
    PurgeModule,
  ],
  providers: [
    SchedulerService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestContextMiddleware).forRoutes('*');
  }
}
