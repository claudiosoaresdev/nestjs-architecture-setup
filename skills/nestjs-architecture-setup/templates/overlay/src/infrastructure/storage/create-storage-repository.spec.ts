import { makeEnvService } from '@test/env/make-env.js';

import { createStorageRepository } from './create-storage-repository.js';
import { DiskStorageRepository } from './disk/disk-storage-repository.js';
import { S3StorageRepository } from './s3/s3-storage-repository.js';

describe('createStorageRepository', () => {
  it('defaults to disk', () => {
    expect(
      createStorageRepository(
        makeEnvService({
          STORAGE_PROVIDER: 'disk',
          STORAGE_DISK_PATH: './tmp/uploads',
        }),
      ),
    ).toBeInstanceOf(DiskStorageRepository);
  });

  it('selects R2', () => {
    const forR2 = vi.spyOn(S3StorageRepository, 'forR2');

    createStorageRepository(
      makeEnvService({
        STORAGE_PROVIDER: 'r2',
        STORAGE_R2_ACCOUNT_ID: 'acc',
        STORAGE_R2_BUCKET: 'bucket',
        STORAGE_R2_ACCESS_KEY_ID: 'id',
        STORAGE_R2_SECRET_ACCESS_KEY: 'secret',
      }),
    );

    expect(forR2).toHaveBeenCalledWith({
      accountId: 'acc',
      bucket: 'bucket',
      accessKeyId: 'id',
      secretAccessKey: 'secret',
    });
  });

  it('selects S3', () => {
    const forS3 = vi.spyOn(S3StorageRepository, 'forS3');

    const storage = createStorageRepository(
      makeEnvService({
        STORAGE_PROVIDER: 's3',
        STORAGE_S3_REGION: 'us-east-1',
        STORAGE_S3_BUCKET: 'bucket',
        STORAGE_S3_ACCESS_KEY_ID: 'id',
        STORAGE_S3_SECRET_ACCESS_KEY: 'secret',
      }),
    );

    expect(storage).toBeInstanceOf(S3StorageRepository);
    expect(forS3).toHaveBeenCalledOnce();
  });
});
