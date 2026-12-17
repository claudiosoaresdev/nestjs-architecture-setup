export class InvalidStorageKeyError extends Error {
  constructor(key: string) {
    super(`Invalid storage key: "${key}"`);
    this.name = 'InvalidStorageKeyError';
  }
}

export const MAX_STORAGE_KEY_LENGTH = 512;

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Guarda única de chave de storage, aplicada por TODOS os adapters: segmentos
 * separados por `/`, sem `..`, sem barra inicial, sem caracteres fora de
 * `[A-Za-z0-9._-]`. É o que impede path traversal no disco e chaves ambíguas
 * no bucket.
 */
export function isValidStorageKey(key: string): boolean {
  if (key.length === 0 || key.length > MAX_STORAGE_KEY_LENGTH) {
    return false;
  }

  return key
    .split('/')
    .every((segment) => SEGMENT.test(segment) && segment !== '..');
}

export function assertValidStorageKey(key: string): void {
  if (!isValidStorageKey(key)) {
    throw new InvalidStorageKeyError(key);
  }
}
