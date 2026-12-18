import bcrypt from 'bcryptjs';

import type { HashComparer } from '@/core/cryptography/hash-comparer.js';
import type { HashGenerator } from '@/core/cryptography/hash-generator.js';

/** Hash de senha com bcrypt (default de `HASH_PROVIDER`). */
export class BcryptHasher implements HashGenerator, HashComparer {
  private dummyHash?: Promise<string>;

  constructor(private readonly rounds = 10) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  async dummyCompare(plain: string): Promise<void> {
    // Hash real gerado uma vez com o mesmo custo: o compare custa igual.
    this.dummyHash ??= this.hash('dummy-password-for-timing');
    await this.compare(plain, await this.dummyHash);
  }
}
