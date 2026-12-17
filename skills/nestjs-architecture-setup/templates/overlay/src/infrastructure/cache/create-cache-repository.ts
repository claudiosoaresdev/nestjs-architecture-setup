import { Redis } from 'ioredis';

import type { CacheRepository } from '@/core/cache/cache-repository.js';
import type { EnvService } from '@/infrastructure/env/env.service.js';

import { InMemoryCacheRepository } from './in-memory/in-memory-cache-repository.js';
import { RedisCacheRepository } from './redis/redis-cache-repository.js';

/**
 * Strategy: escolhe o adapter de cache por `CACHE_PROVIDER`.
 *
 * Função pura extraída do `useFactory` para ser testável sem montar módulo, e
 * com construção PREGUIÇOSA: só o adapter escolhido nasce — instanciar o Redis
 * sempre abriria conexão em toda máquina de desenvolvimento.
 *
 * O `default` cai em memória: errar a chave nunca aponta para um Redis real.
 */
export function createCacheRepository(env: EnvService): CacheRepository {
  const keyPrefix = env.get('CACHE_KEY_PREFIX');
  const defaultTtlSeconds = env.get('CACHE_DEFAULT_TTL_SECONDS');

  switch (env.get('CACHE_PROVIDER')) {
    case 'redis':
      return new RedisCacheRepository(
        new Redis(env.get('REDIS_URL') ?? '', {
          lazyConnect: false,
          maxRetriesPerRequest: 3,
        }),
        { keyPrefix, defaultTtlSeconds },
      );
    case 'memory':
    default:
      return new InMemoryCacheRepository({ keyPrefix, defaultTtlSeconds });
  }
}
