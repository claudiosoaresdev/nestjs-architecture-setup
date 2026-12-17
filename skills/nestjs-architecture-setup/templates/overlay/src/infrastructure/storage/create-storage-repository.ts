import type { StorageRepository } from '@/core/storage/storage-repository.js';
import type { EnvService } from '@/infrastructure/env/env.service.js';

import { DiskStorageRepository } from './disk/disk-storage-repository.js';
import { S3StorageRepository } from './s3/s3-storage-repository.js';

/**
 * Strategy: escolhe o adapter de arquivos por `STORAGE_PROVIDER`.
 *
 * - `disk` (default): desenvolvimento;
 * - `r2`: produção (Cloudflare R2);
 * - `s3`: alternativa (AWS S3 ou compatível).
 *
 * Construção preguiçosa: o `S3Client` só nasce se um bucket for escolhido. As
 * chaves do ramo já foram exigidas pelo schema de env — o `?? ''` só informa o
 * compilador. O `default` é o disco: nada sai da máquina por engano.
 */
export function createStorageRepository(env: EnvService): StorageRepository {
  switch (env.get('STORAGE_PROVIDER')) {
    case 'r2':
      return S3StorageRepository.forR2({
        accountId: env.get('STORAGE_R2_ACCOUNT_ID') ?? '',
        bucket: env.get('STORAGE_R2_BUCKET') ?? '',
        accessKeyId: env.get('STORAGE_R2_ACCESS_KEY_ID') ?? '',
        secretAccessKey: env.get('STORAGE_R2_SECRET_ACCESS_KEY') ?? '',
      });
    case 's3':
      return S3StorageRepository.forS3({
        region: env.get('STORAGE_S3_REGION') ?? '',
        bucket: env.get('STORAGE_S3_BUCKET') ?? '',
        accessKeyId: env.get('STORAGE_S3_ACCESS_KEY_ID') ?? '',
        secretAccessKey: env.get('STORAGE_S3_SECRET_ACCESS_KEY') ?? '',
        endpoint: env.get('STORAGE_S3_ENDPOINT'),
      });
    case 'disk':
    default:
      return new DiskStorageRepository(env.get('STORAGE_DISK_PATH'));
  }
}
