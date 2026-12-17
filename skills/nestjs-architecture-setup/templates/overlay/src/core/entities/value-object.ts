import { isDeepStrictEqual } from 'node:util';

/**
 * ValueObject — igualdade por valor, sem identidade.
 *
 * `isDeepStrictEqual` em vez de `JSON.stringify`: ignora a ordem das chaves,
 * compara `Date` pelo instante e não engasga com `undefined`.
 */
export abstract class ValueObject<Props> {
  protected readonly props: Props;

  protected constructor(props: Props) {
    this.props = props;
  }

  public equals(vo: ValueObject<unknown> | null | undefined): boolean {
    if (vo === this) {
      return true;
    }

    if (vo === null || vo === undefined) {
      return false;
    }

    return isDeepStrictEqual(vo.props, this.props);
  }
}
