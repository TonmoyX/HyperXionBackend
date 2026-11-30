import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { env } from '../config/env';

interface Entry {
  value: string;
  expiresAt: number;
}

/**
 * Short-lived application cache for public API reads.
 * Uses Redis when REDIS_URL is configured, otherwise an in-process map.
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly memory = new Map<string, Entry>();
  readonly redis?: Redis;
  private readonly prefix = 'hx:cache:';

  constructor() {
    const url = env().REDIS_URL;
    if (url) {
      this.redis = new Redis(url, { maxRetriesPerRequest: 2, lazyConnect: false });
      this.redis.on('error', (e) => this.logger.warn(`Redis error: ${e.message}`));
    }
  }

  get driver(): 'redis' | 'memory' {
    return this.redis ? 'redis' : 'memory';
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      if (this.redis) {
        const v = await this.redis.get(this.prefix + key);
        return v ? (JSON.parse(v) as T) : undefined;
      }
      const e = this.memory.get(key);
      if (!e) return undefined;
      if (e.expiresAt < Date.now()) {
        this.memory.delete(key);
        return undefined;
      }
      return JSON.parse(e.value) as T;
    } catch {
      return undefined;
    }
  }

  async set(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    const json = JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? Number(v) : v));
    try {
      if (this.redis) await this.redis.set(this.prefix + key, json, 'EX', ttlSeconds);
      else {
        if (this.memory.size > 5000) this.memory.clear();
        this.memory.set(key, { value: json, expiresAt: Date.now() + ttlSeconds * 1000 });
      }
    } catch (e) {
      this.logger.warn(`Cache set failed: ${(e as Error).message}`);
    }
  }

  async wrap<T>(key: string, ttlSeconds: number, producer: () => Promise<T>): Promise<T> {
    const hit = await this.get<T>(key);
    if (hit !== undefined) return hit;
    const value = await producer();
    if (value !== null && value !== undefined) await this.set(key, value, ttlSeconds);
    return value;
  }

  /** Invalidates every key under one or more prefixes (e.g. "public:missions"). */
  async invalidate(...prefixes: string[]): Promise<void> {
    for (const p of prefixes) {
      if (this.redis) {
        let cursor = '0';
        do {
          const [next, keys] = await this.redis.scan(cursor, 'MATCH', `${this.prefix}${p}*`, 'COUNT', 200);
          cursor = next;
          if (keys.length) await this.redis.del(...keys);
        } while (cursor !== '0');
      } else {
        for (const k of this.memory.keys()) if (k.startsWith(p)) this.memory.delete(k);
      }
    }
  }

  async ping(): Promise<boolean> {
    if (!this.redis) return true;
    try {
      return (await this.redis.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    await this.redis?.quit().catch(() => undefined);
  }
}
