import { makeEnvService } from '@test/env/make-env.js';

import { createCacheRepository } from './create-cache-repository.js';
import { InMemoryCacheRepository } from './in-memory/in-memory-cache-repository.js';
import { RedisCacheRepository } from './redis/redis-cache-repository.js';

const { RedisMock } = vi.hoisted(() => ({
  RedisMock: vi.fn(function () {
    return { quit: vi.fn() };
  }),
}));

vi.mock('ioredis', () => ({ Redis: RedisMock }));

describe('createCacheRepository', () => {
  beforeEach(() => {
    RedisMock.mockClear();
  });

  it('defaults to memory without touching Redis', () => {
    const cache = createCacheRepository(
      makeEnvService({ CACHE_PROVIDER: 'memory', CACHE_KEY_PREFIX: 'app:' }),
    );

    expect(cache).toBeInstanceOf(InMemoryCacheRepository);
    expect(RedisMock).not.toHaveBeenCalled();
  });

  it('builds the Redis adapter only when selected', () => {
    const cache = createCacheRepository(
      makeEnvService({
        CACHE_PROVIDER: 'redis',
        CACHE_KEY_PREFIX: 'app:',
        REDIS_URL: 'redis://localhost:6379/0',
      }),
    );

    expect(cache).toBeInstanceOf(RedisCacheRepository);
    expect(RedisMock).toHaveBeenCalledWith(
      'redis://localhost:6379/0',
      expect.any(Object),
    );
  });
});
