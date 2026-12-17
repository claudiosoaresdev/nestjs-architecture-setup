import type { Redis } from 'ioredis';

import { RedisCacheRepository } from './redis-cache-repository.js';

function makeRedis() {
  return {
    get: vi.fn(),
    set: vi.fn(),
    unlink: vi.fn(),
    scan: vi.fn(),
    quit: vi.fn(),
  };
}

describe('RedisCacheRepository (unit)', () => {
  let redis: ReturnType<typeof makeRedis>;
  let cache: RedisCacheRepository;

  beforeEach(() => {
    redis = makeRedis();
    cache = new RedisCacheRepository(redis as unknown as Redis, {
      keyPrefix: 'app:',
    });
  });

  it('serializes values as JSON under the prefix', async () => {
    await cache.set('k', { a: 1 });

    expect(redis.set).toHaveBeenCalledWith('app:k', '{"a":1}');
  });

  it('sets an expiration when a TTL is given', async () => {
    await cache.set('k', 1, 30);

    expect(redis.set).toHaveBeenCalledWith('app:k', '1', 'EX', 30);
  });

  it('uses the default TTL', async () => {
    cache = new RedisCacheRepository(redis as unknown as Redis, {
      defaultTtlSeconds: 60,
    });
    await cache.set('k', 1);

    expect(redis.set).toHaveBeenCalledWith('k', '1', 'EX', 60);
  });

  it('parses stored JSON and returns null when missing', async () => {
    redis.get.mockResolvedValueOnce('{"a":1}').mockResolvedValueOnce(null);

    expect(await cache.get('k')).toEqual({ a: 1 });
    expect(await cache.get('k')).toBeNull();
    expect(redis.get).toHaveBeenCalledWith('app:k');
  });

  it('scans and unlinks by prefix, escaping glob characters', async () => {
    redis.scan
      .mockResolvedValueOnce(['7', ['app:u*:1']])
      .mockResolvedValueOnce(['0', []]);

    await cache.deleteByPrefix('u*:');

    expect(redis.scan).toHaveBeenCalledWith(
      '0',
      'MATCH',
      'app:u\\*:*',
      'COUNT',
      500,
    );
    expect(redis.scan).toHaveBeenCalledTimes(2);
    expect(redis.unlink).toHaveBeenCalledOnce();
    expect(redis.unlink).toHaveBeenCalledWith('app:u*:1');
  });

  it('closes the connection on module destroy', async () => {
    await cache.onModuleDestroy();

    expect(redis.quit).toHaveBeenCalledOnce();
  });
});
