import { assertValidStorageKey } from '@/core/storage/storage-key.js';
import {
  type StoredObject,
  StorageRepository,
  type UploadParams,
} from '@/core/storage/storage-repository.js';

/** Storage em memória para testes unitários de use case. */
export class InMemoryStorageRepository extends StorageRepository {
  public readonly items = new Map<string, UploadParams>();

  upload(params: UploadParams): Promise<StoredObject> {
    assertValidStorageKey(params.key);
    this.items.set(params.key, params);

    return Promise.resolve({ key: params.key });
  }

  download(key: string): Promise<Buffer | null> {
    return Promise.resolve(this.items.get(key)?.body ?? null);
  }

  delete(key: string): Promise<void> {
    this.items.delete(key);
    return Promise.resolve();
  }

  exists(key: string): Promise<boolean> {
    return Promise.resolve(this.items.has(key));
  }
}
