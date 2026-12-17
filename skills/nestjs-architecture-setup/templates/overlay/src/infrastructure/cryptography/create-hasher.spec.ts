import { makeEnvService } from '@test/env/make-env.js';

import { BcryptHasher } from './bcrypt-hasher.js';
import { createHasher } from './create-hasher.js';
import { ScryptHasher } from './scrypt-hasher.js';

describe('createHasher', () => {
  it('defaults to bcrypt', () => {
    expect(
      createHasher(
        makeEnvService({ HASH_PROVIDER: 'bcrypt', HASH_BCRYPT_ROUNDS: 4 }),
      ),
    ).toBeInstanceOf(BcryptHasher);
  });

  it('selects scrypt', () => {
    expect(
      createHasher(makeEnvService({ HASH_PROVIDER: 'scrypt' })),
    ).toBeInstanceOf(ScryptHasher);
  });
});
