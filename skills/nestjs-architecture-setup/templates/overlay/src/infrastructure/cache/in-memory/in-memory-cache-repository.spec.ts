import { InMemoryCacheRepository } from './in-memory-cache-repository.js';

describe('InMemoryCacheRepository', () => {
  let now: number;
  let cache: InMemoryCacheRepository;

  beforeEach(() => {
    now = 1_000_000;
    cache = new InMemoryCacheRepository({ now: () => now });
  });

  it('stores and reads JSON values', async () => {
    await cache.set('user:1', { name: 'Ana', tags: ['a'] });

    expect(await cache.get('user:1')).toEqual({ name: 'Ana', tags: ['a'] });
  });

  it('returns null for unknown keys', async () => {
    expect(await cache.get('missing')).toBeNull();
  });

  it('expires values after the TTL', async () => {
    await cache.set('k', 1, 10);

    now += 9_999;
    expect(await cache.get('k')).toBe(1);

    now += 1;
    expect(await cache.get('k')).toBeNull();
  });

  it('applies the default TTL', async () => {
    cache = new InMemoryCacheRepository({
      now: () => now,
      defaultTtlSeconds: 1,
    });
    await cache.set('k', 'v');

    now += 1_000;
    expect(await cache.get('k')).toBeNull();
  });

  it('deletes a key', async () => {
    await cache.set('k', 'v');
    await cache.delete('k');

    expect(await cache.get('k')).toBeNull();
  });

  it('deletes by prefix', async () => {
    await cache.set('users:1', 1);
    await cache.set('users:2', 2);
    await cache.set('posts:1', 3);

    await cache.deleteByPrefix('users:');

    expect(await cache.get('users:1')).toBeNull();
    expect(await cache.get('users:2')).toBeNull();
    expect(await cache.get('posts:1')).toBe(3);
  });

  it('isolates keys by prefix', async () => {
    const a = new InMemoryCacheRepository({ keyPrefix: 'a:' });
    await a.set('k', 1);
    await a.deleteByPrefix('');

    expect(await a.get('k')).toBeNull();
  });

  it('evicts the oldest entry above maxEntries', async () => {
    cache = new InMemoryCacheRepository({ maxEntries: 2 });
    await cache.set('a', 1);
    await cache.set('b', 2);
    await cache.set('c', 3);

    expect(await cache.get('a')).toBeNull();
    expect(await cache.get('c')).toBe(3);
  });

  it('fails fast on values that are not JSON-serializable', async () => {
    await expect(cache.set('k', BigInt(1))).rejects.toThrow();
  });
});
