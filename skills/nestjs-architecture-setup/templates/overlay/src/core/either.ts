/**
 * Either — erro de negócio como valor.
 *
 * O use case devolve `Left` (erro esperado) ou `Right` (sucesso) em vez de
 * lançar exception. `isLeft()`/`isRight()` são type guards: depois de
 * `if (result.isLeft())` o TypeScript sabe que `result.value` é o erro.
 */
export class Left<L, R> {
  readonly value: L;

  constructor(value: L) {
    this.value = value;
  }

  isLeft(): this is Left<L, R> {
    return true;
  }

  isRight(): this is Right<L, R> {
    return false;
  }
}

export class Right<L, R> {
  readonly value: R;

  constructor(value: R) {
    this.value = value;
  }

  isLeft(): this is Left<L, R> {
    return false;
  }

  isRight(): this is Right<L, R> {
    return true;
  }
}

export type Either<L, R> = Left<L, R> | Right<L, R>;

export const left = <L, R>(value: L): Either<L, R> => new Left(value);

export const right = <L, R>(value: R): Either<L, R> => new Right(value);
