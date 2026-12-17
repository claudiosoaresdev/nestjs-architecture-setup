import type { EnvService } from '@/infrastructure/env/env.service.js';

import { BcryptHasher } from './bcrypt-hasher.js';
import { ScryptHasher } from './scrypt-hasher.js';

/**
 * Strategy: escolhe o algoritmo de hash de senha por `HASH_PROVIDER`.
 * Uma instância só satisfaz `HashGenerator` E `HashComparer`.
 */
export function createHasher(env: EnvService): BcryptHasher | ScryptHasher {
  switch (env.get('HASH_PROVIDER')) {
    case 'scrypt':
      return new ScryptHasher();
    case 'bcrypt':
    default:
      return new BcryptHasher(env.get('HASH_BCRYPT_ROUNDS'));
  }
}
