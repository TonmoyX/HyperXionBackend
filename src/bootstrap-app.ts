import { INestApplication, LogLevel, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { AppModule } from './app.module';
import { env } from './config/env';
import { LocalStorageProvider } from './media/storage/local.storage';

const LEVELS: LogLevel[] = ['error', 'warn', 'log', 'debug', 'verbose'];

/** Shared app factory used by main.ts and the e2e tests. */
export async function createApp(): Promise<INestApplication> {
  const cfg = env();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: LEVELS.slice(0, LEVELS.indexOf(cfg.LOG_LEVEL) + 1),
  });

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(compression());
  app.use(cookieParser());

  // Binary bodies only for the signed local-upload endpoint; JSON everywhere else.
  app.use('/api/v1/media/local-upload', express.raw({ type: () => true, limit: '260mb' }));
  app.use(express.json({ limit: '1mb' }));

  // Local files are always served (existing local media keeps working after switching to R2).
  {
    const local = new LocalStorageProvider();
    app.use(
      '/media',
      (_req: express.Request, res: express.Response, next: express.NextFunction) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        // Allow only our own sites to embed media (e.g. the PDF viewer); never arbitrary frames.
        res.removeHeader('X-Frame-Options');
        const ancestors = [...new Set(["'self'", cfg.NEXT_PUBLIC_SITE_URL, ...cfg.ALLOWED_ORIGINS.split(',')].map((o) => o.trim()).filter(Boolean))].join(' ');
        res.setHeader('Content-Security-Policy', `default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors ${ancestors}`);
        next();
      },
      express.static(local.staticRoot, { maxAge: '365d', immutable: true, index: false, dotfiles: 'deny', fallthrough: false }),
    );
  }

  app.enableCors({
    origin: cfg.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['content-type', 'x-csrf-token', 'x-attempt-token', 'x-request-id'],
    exposedHeaders: ['x-request-id'],
  });

  app.setGlobalPrefix('api/v1', { exclude: ['/'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: false } }));
  app.enableShutdownHooks();

  if (cfg.API_DOCS_ENABLED && cfg.NODE_ENV !== 'production') {
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('HyperXion API')
        .setDescription('Public content, quiz engine and Admin Control Center API. All admin endpoints require a session cookie and, for writes, the X-CSRF-Token header.')
        .setVersion('1.0')
        .addCookieAuth('hx_admin_session', { type: 'apiKey', in: 'cookie' }, 'session')
        .addApiKey({ type: 'apiKey', in: 'header', name: 'x-csrf-token' }, 'csrf')
        .build(),
    );
    SwaggerModule.setup('api/docs', app, doc, { jsonDocumentUrl: 'api/docs/openapi.json' });
  }
  return app;
}
