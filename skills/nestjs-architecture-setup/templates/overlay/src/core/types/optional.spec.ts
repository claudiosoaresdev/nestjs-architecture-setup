import type { Optional } from './optional.js';

interface Props {
  name: string;
  createdAt: Date;
}

describe('Optional', () => {
  it('makes only the chosen keys optional', () => {
    expectTypeOf<Optional<Props, 'createdAt'>>().toEqualTypeOf<
      { createdAt?: Date } & { name: string }
    >();

    const value: Optional<Props, 'createdAt'> = { name: 'a' };
    expect(value.createdAt).toBeUndefined();
  });

  it('rejects unknown keys at compile time', () => {
    // @ts-expect-error — 'unknown' não é chave de Props
    expectTypeOf<Optional<Props, 'unknown'>>().not.toBeNever();
  });
});
