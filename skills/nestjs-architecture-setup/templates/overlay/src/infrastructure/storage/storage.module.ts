import { Global, Module } from '@nestjs/common';

import { StorageRepository } from '@/core/storage/storage-repository.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

import { createStorageRepository } from './create-storage-repository.js';

/**
 * Liga a port `StorageRepository` ao adapter escolhido por `STORAGE_PROVIDER`
 * (disk | r2 | s3). Só a port sai do módulo.
 */
@Global()
@Module({
  providers: [
    {
      provide: StorageRepository,
      inject: [EnvService],
      useFactory: createStorageRepository,
    },
  ],
  exports: [StorageRepository],
})
export class StorageModule {}
