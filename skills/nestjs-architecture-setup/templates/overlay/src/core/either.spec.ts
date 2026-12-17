import { type Either, left, right } from './either.js';

function doSomething(shouldSucceed: boolean): Either<string, number> {
  return shouldSucceed ? right(10) : left('error');
}

describe('Either', () => {
  it('returns a Right on success', () => {
    const result = doSomething(true);

    expect(result.isRight()).toBe(true);
    expect(result.isLeft()).toBe(false);
    expect(result.value).toBe(10);
  });

  it('returns a Left on error', () => {
    const result = doSomething(false);

    expect(result.isLeft()).toBe(true);
    expect(result.isRight()).toBe(false);
    expect(result.value).toBe('error');
  });

  it('narrows the value type through the type guards', () => {
    const result = doSomething(false);

    if (result.isLeft()) {
      expectTypeOf(result.value).toEqualTypeOf<string>();
    } else {
      expectTypeOf(result.value).toEqualTypeOf<number>();
    }
  });
});
