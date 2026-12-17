/**
 * Port de cache (shared kernel).
 *
 * Capacidade técnica genérica: qualquer contexto a usa e nenhum a possui. O
 * domínio não sabe se o valor mora em memória ou no Redis — a escolha é do
 * `CacheModule` (`CACHE_PROVIDER`). Valores trafegam como JSON.
 */
export abstract class CacheRepository {
  abstract get<T>(key: string): Promise<T | null>;
  /** `ttlSeconds` omitido = sem expiração. */
  abstract set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  abstract delete(key: string): Promise<void>;
  /** Remove todas as chaves que começam com `prefix`. */
  abstract deleteByPrefix(prefix: string): Promise<void>;
}
