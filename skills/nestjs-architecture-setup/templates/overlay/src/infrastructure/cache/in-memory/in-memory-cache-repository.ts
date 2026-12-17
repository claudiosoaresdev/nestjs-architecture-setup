import { CacheRepository } from '@/core/cache/cache-repository.js';

interface Entry {
  value: string;
  expiresAt: number | null;
}

export interface InMemoryCacheOptions {
  keyPrefix?: string;
  defaultTtlSeconds?: number;
  /** Teto de entradas; ao estourar, sai a mais antiga (ordem de inserção). */
  maxEntries?: number;
  now?: () => number;
}

/**
 * Cache em memória do processo — default de desenvolvimento e de testes.
 *
 * Guarda JSON (como o Redis) para que um valor não-serializável falhe AQUI e
 * não só em produção. Não é compartilhado entre instâncias: com mais de uma
 * réplica, use `CACHE_PROVIDER=redis`.
 */
export class InMemoryCacheRepository extends CacheRepository {
  private readonly entries = new Map<string, Entry>();
  private readonly keyPrefix: string;
  private readonly defaultTtlSeconds?: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(options: InMemoryCacheOptions = {}) {
    super();
    this.keyPrefix = options.keyPrefix ?? '';
    this.defaultTtlSeconds = options.defaultTtlSeconds;
    this.maxEntries = options.maxEntries ?? 10_000;
    this.now = options.now ?? Date.now;
  }

  get<T>(key: string): Promise<T | null> {
    const fullKey = this.keyPrefix + key;
    const entry = this.entries.get(fullKey);

    if (!entry) {
      return Promise.resolve(null);
    }

    if (entry.expiresAt !== null && entry.expiresAt <= this.now()) {
      this.entries.delete(fullKey);
      return Promise.resolve(null);
    }

    return Promise.resolve(JSON.parse(entry.value) as T);
  }

  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const fullKey = this.keyPrefix + key;
    const ttl = ttlSeconds ?? this.defaultTtlSeconds;
    let serialized: string;

    try {
      serialized = JSON.stringify(value);
    } catch (error) {
      return Promise.reject(
        error instanceof Error ? error : new Error(String(error)),
      );
    }

    this.entries.delete(fullKey);
    this.entries.set(fullKey, {
      value: serialized,
      expiresAt: ttl ? this.now() + ttl * 1000 : null,
    });

    if (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;

      if (oldestKey !== undefined) {
        this.entries.delete(oldestKey);
      }
    }

    return Promise.resolve();
  }

  delete(key: string): Promise<void> {
    this.entries.delete(this.keyPrefix + key);
    return Promise.resolve();
  }

  deleteByPrefix(prefix: string): Promise<void> {
    const fullPrefix = this.keyPrefix + prefix;

    for (const key of this.entries.keys()) {
      if (key.startsWith(fullPrefix)) {
        this.entries.delete(key);
      }
    }

    return Promise.resolve();
  }
}
