import { randomBytes } from 'node:crypto';

import { Redis } from 'ioredis';

import { RedisCacheRepository } from './redis-cache-repository.js';

/** Integração contra o `redis-test` do compose (porta 6380, sem senha). */
describe('RedisCacheRepository (e2e)', () => {
  const prefix = `e2e:${randomBytes(4).toString('hex')}:`;
  const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6380/0');
  const cache = new RedisCacheRepository(redis, { keyPrefix: prefix });

  afterAll(async () => {
    await cache.deleteByPrefix('');
    await cache.onModuleDestroy();
  });

  it('round-trips JSON values', async () => {
    await cache.set('user:1', { name: 'Ana' });

    expect(await cache.get('user:1')).toEqual({ name: 'Ana' });
  });

  it('applies the TTL in Redis', async () => {
    await cache.set('ttl', 1, 60);

    const ttl = await redis.ttl(`${prefix}ttl`);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
  });

  it('deletes by prefix across SCAN pages', async () => {
    await Promise.all(
      Array.from({ length: 1200 }, (_, i) => cache.set(`bulk:${i}`, i)),
    );
    await cache.set('keep', true);

    await cache.deleteByPrefix('bulk:');

    expect(await redis.keys(`${prefix}bulk:*`)).toHaveLength(0);
    expect(await cache.get('keep')).toBe(true);
  });
});
