import { BcryptHasher } from './bcrypt-hasher.js';
import { ScryptHasher } from './scrypt-hasher.js';

describe.each([
  ['BcryptHasher', () => new BcryptHasher(4)],
  ['ScryptHasher', () => new ScryptHasher({ N: 1024, r: 8, p: 1 })],
])('%s', (_name, makeHasher) => {
  const hasher = makeHasher();

  it('hashes and verifies a password', async () => {
    const hash = await hasher.hash('S3cret!');

    expect(hash).not.toBe('S3cret!');
    expect(await hasher.compare('S3cret!', hash)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hasher.hash('S3cret!');

    expect(await hasher.compare('wrong', hash)).toBe(false);
  });

  it('dummyCompare resolves without a result', async () => {
    await expect(hasher.dummyCompare('x')).resolves.toBeUndefined();
  });

  it('salts every hash', async () => {
    expect(await hasher.hash('same')).not.toBe(await hasher.hash('same'));
  });
});

describe('ScryptHasher', () => {
  it('rejects malformed hashes instead of throwing', async () => {
    const hasher = new ScryptHasher({ N: 1024, r: 8, p: 1 });

    expect(await hasher.compare('x', 'bcrypt$whatever')).toBe(false);
    expect(await hasher.compare('x', '')).toBe(false);
  });

  it('keeps the cost parameters inside the hash', async () => {
    const hash = await new ScryptHasher({ N: 1024, r: 8, p: 1 }).hash('x');

    expect(hash.startsWith('scrypt$1024$8$1$')).toBe(true);
    expect(await new ScryptHasher().compare('x', hash)).toBe(true);
  });
});
