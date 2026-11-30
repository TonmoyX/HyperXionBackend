import { execSync } from 'node:child_process';
import { config } from 'dotenv';

/**
 * Applies migrations to the dedicated test database (non-destructive: `migrate deploy`).
 * Tests use unique identifiers per run, so no data wipe is needed. Never touches the dev database.
 */
export default function globalSetup() {
  config();
  const url = testDatabaseUrl();
  process.env.DATABASE_URL = url;
  // DIRECT_URL must point at the test database too, or migrations would run against the dev database.
  const directUrl = process.env.TEST_DIRECT_URL || url;
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url, DIRECT_URL: directUrl } });
}

export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const u = new URL(process.env.DATABASE_URL!);
  const name = u.pathname.replace(/\/$/, '');
  if (!name.endsWith('_test')) u.pathname = `${name}_test`;
  return u.toString();
}
