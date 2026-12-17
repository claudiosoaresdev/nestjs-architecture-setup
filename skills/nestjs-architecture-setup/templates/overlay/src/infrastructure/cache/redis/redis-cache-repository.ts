import type { OnModuleDestroy } from '@nestjs/common';
import type { Redis } from 'ioredis';

import { CacheRepository } from '@/core/cache/cache-repository.js';

export interface RedisCacheOptions {
  keyPrefix?: string;
  defaultTtlSeconds?: number;
}

/**
 * Cache no Redis — compartilhado entre réplicas. O client chega pronto
 * (construído pela factory), o que deixa este adapter testável sem rede.
 *
 * `deleteByPrefix` usa SCAN (não `KEYS`, que bloqueia o Redis inteiro) e
 * `UNLINK` (remoção assíncrona no servidor).
 */
export class RedisCacheRepository
  extends CacheRepository
  implements OnModuleDestroy
{
  private readonly keyPrefix: string;
  private readonly defaultTtlSeconds?: number;

  constructor(
    private readonly redis: Redis,
    options: RedisCacheOptions = {},
  ) {
    super();
    this.keyPrefix = options.keyPrefix ?? '';
    this.defaultTtlSeconds = options.defaultTtlSeconds;
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.redis.get(this.keyPrefix + key);

    return value === null ? null : (JSON.parse(value) as T);
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const ttl = ttlSeconds ?? this.defaultTtlSeconds;
    const payload = JSON.stringify(value);

    if (ttl) {
      await this.redis.set(this.keyPrefix + key, payload, 'EX', ttl);
      return;
    }

    await this.redis.set(this.keyPrefix + key, payload);
  }

  async delete(key: string): Promise<void> {
    await this.redis.unlink(this.keyPrefix + key);
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    const pattern = `${escapeGlob(this.keyPrefix + prefix)}*`;
    let cursor = '0';

    do {
      const [nextCursor, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        500,
      );

      if (keys.length > 0) {
        await this.redis.unlink(...keys);
      }

      cursor = nextCursor;
    } while (cursor !== '0');
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }
}

function escapeGlob(value: string): string {
  return value.replace(/[*?[\]\\]/g, '\\$&');
}
