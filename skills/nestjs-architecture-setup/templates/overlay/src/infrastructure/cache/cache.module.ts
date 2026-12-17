import { Global, Module } from '@nestjs/common';

import { CacheRepository } from '@/core/cache/cache-repository.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

import { createCacheRepository } from './create-cache-repository.js';

/**
 * Liga a port `CacheRepository` ao adapter escolhido por `CACHE_PROVIDER`
 * (memory | redis). `@Global()`: cache é capacidade do shared kernel.
 */
@Global()
@Module({
  providers: [
    {
      provide: CacheRepository,
      inject: [EnvService],
      useFactory: createCacheRepository,
    },
  ],
  exports: [CacheRepository],
})
export class CacheModule {}
