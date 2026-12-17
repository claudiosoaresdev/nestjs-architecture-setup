import {
  assertValidStorageKey,
  InvalidStorageKeyError,
  isValidStorageKey,
  MAX_STORAGE_KEY_LENGTH,
} from './storage-key.js';

describe('storage key', () => {
  it.each(['file.png', 'avatars/123.png', 'a/b/c_d-e.f'])(
    'accepts %s',
    (key) => {
      expect(isValidStorageKey(key)).toBe(true);
    },
  );

  it.each([
    '',
    '/abs.png',
    '../etc/passwd',
    'a/../b',
    'a//b',
    'a/',
    '.hidden',
    'with space.png',
    'a\\b',
    'x'.repeat(MAX_STORAGE_KEY_LENGTH + 1),
  ])('rejects %j', (key) => {
    expect(isValidStorageKey(key)).toBe(false);
  });

  it('throws InvalidStorageKeyError on assert', () => {
    expect(() => assertValidStorageKey('../x')).toThrow(InvalidStorageKeyError);
    expect(() => assertValidStorageKey('ok.txt')).not.toThrow();
  });
});
