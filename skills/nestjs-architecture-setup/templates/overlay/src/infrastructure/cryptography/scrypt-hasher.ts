import {
  randomBytes,
  scrypt as scryptCallback,
  type ScryptOptions,
  timingSafeEqual,
} from 'node:crypto';

import type { HashComparer } from '@/core/cryptography/hash-comparer.js';
import type { HashGenerator } from '@/core/cryptography/hash-generator.js';

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function scrypt(
  password: string,
  salt: Buffer,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, options, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });
}

/**
 * Hash de senha com scrypt nativo do Node (sem dependência nativa).
 *
 * Formato autodescritivo `scrypt$N$r$p$salt$hash` (base64): os parâmetros
 * viajam com o hash, então endurecer o custo no futuro não invalida senhas
 * antigas. A comparação é em tempo constante.
 */
export class ScryptHasher implements HashGenerator, HashComparer {
  private dummyHash?: Promise<string>;

  constructor(
    private readonly params: { N: number; r: number; p: number } = {
      N: 16_384,
      r: 8,
      p: 1,
    },
  ) {}

  async hash(plain: string): Promise<string> {
    const { N, r, p } = this.params;
    const salt = randomBytes(SALT_LENGTH);
    const key = await scrypt(plain, salt, {
      N,
      r,
      p,
      maxmem: 64 * 1024 * 1024,
    });

    return [
      'scrypt',
      N,
      r,
      p,
      salt.toString('base64'),
      key.toString('base64'),
    ].join('$');
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    const [algorithm, N, r, p, salt, expected] = hash.split('$');

    if (algorithm !== 'scrypt' || !N || !r || !p || !salt || !expected) {
      return false;
    }

    const expectedKey = Buffer.from(expected, 'base64');
    const key = await scrypt(plain, Buffer.from(salt, 'base64'), {
      N: Number(N),
      r: Number(r),
      p: Number(p),
      maxmem: 64 * 1024 * 1024,
    });

    return (
      key.length === expectedKey.length && timingSafeEqual(key, expectedKey)
    );
  }

  async dummyCompare(plain: string): Promise<void> {
    // Hash real gerado uma vez com os mesmos parâmetros: o compare custa igual.
    this.dummyHash ??= this.hash('dummy-password-for-timing');
    await this.compare(plain, await this.dummyHash);
  }
}
