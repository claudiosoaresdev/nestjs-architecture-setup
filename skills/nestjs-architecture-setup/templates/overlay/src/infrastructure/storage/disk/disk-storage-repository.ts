import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

import { assertValidStorageKey } from '@/core/storage/storage-key.js';
import {
  type StoredObject,
  StorageRepository,
  type UploadParams,
} from '@/core/storage/storage-repository.js';

/**
 * `STORAGE_PROVIDER=disk` (default de desenvolvimento): arquivos no disco
 * local, sob `STORAGE_DISK_PATH`. Proibido em produção pelo schema de env —
 * o disco de container é efêmero.
 *
 * Duas barreiras contra path traversal: a validação da chave e a checagem de
 * que o caminho resolvido continua dentro da raiz.
 */
export class DiskStorageRepository extends StorageRepository {
  private readonly root: string;

  constructor(rootPath: string) {
    super();
    this.root = resolve(rootPath);
  }

  async upload({ key, body }: UploadParams): Promise<StoredObject> {
    const path = this.pathFor(key);

    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);

    return { key };
  }

  async download(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.pathFor(key));
    } catch (error) {
      if (isNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      return (await stat(this.pathFor(key))).isFile();
    } catch (error) {
      if (isNotFound(error)) {
        return false;
      }
      throw error;
    }
  }

  private pathFor(key: string): string {
    assertValidStorageKey(key);

    const path = resolve(this.root, key);

    if (!path.startsWith(this.root + sep)) {
      throw new Error('Storage key resolves outside the storage root');
    }

    return path;
  }
}

function isNotFound(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
}
