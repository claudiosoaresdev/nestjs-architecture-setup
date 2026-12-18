import type { HashComparer } from '@/core/cryptography/hash-comparer.js';
import type { HashGenerator } from '@/core/cryptography/hash-generator.js';

/** Hasher determinístico e instantâneo para testes unitários de use case. */
export class FakeHasher implements HashGenerator, HashComparer {
  hash(plain: string): Promise<string> {
    return Promise.resolve(plain.concat('-hashed'));
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return Promise.resolve(plain.concat('-hashed') === hash);
  }

  dummyCompare(): Promise<void> {
    return Promise.resolve();
  }
}
