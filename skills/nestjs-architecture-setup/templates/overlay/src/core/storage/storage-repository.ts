export interface UploadParams {
  /** Chave relativa: `avatars/<id>.png`. Validada por `assertValidStorageKey`. */
  key: string;
  body: Buffer;
  contentType: string;
}

export interface StoredObject {
  key: string;
}

/**
 * Port de armazenamento de arquivos (shared kernel). O domínio não sabe se o
 * arquivo vai para o disco, R2 ou S3 — a escolha é do `StorageModule`
 * (`STORAGE_PROVIDER`).
 */
export abstract class StorageRepository {
  abstract upload(params: UploadParams): Promise<StoredObject>;
  /** `null` quando a chave não existe. */
  abstract download(key: string): Promise<Buffer | null>;
  abstract delete(key: string): Promise<void>;
  abstract exists(key: string): Promise<boolean>;
}
