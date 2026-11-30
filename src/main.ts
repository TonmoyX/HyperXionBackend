import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { createApp } from './bootstrap-app';
import { env } from './config/env';

async function bootstrap() {
  const cfg = env(); // validates configuration before anything else starts
  const app = await createApp();
  await app.listen(cfg.PORT);
  const log = new Logger('Bootstrap');
  log.log(`HyperXion API listening on http://localhost:${cfg.PORT}/api/v1 (${cfg.NODE_ENV})`);
  if (cfg.API_DOCS_ENABLED && cfg.NODE_ENV !== 'production') log.log(`API docs: http://localhost:${cfg.PORT}/api/docs`);
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
