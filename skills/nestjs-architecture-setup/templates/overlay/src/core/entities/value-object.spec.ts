import { ValueObject } from './value-object.js';

class Money extends ValueObject<{
  amount: number;
  currency: string;
  at?: Date;
}> {
  static create(amount: number, currency: string, at?: Date) {
    return new Money({ amount, currency, at });
  }
}

describe('ValueObject', () => {
  it('is equal when props are deeply equal', () => {
    expect(Money.create(10, 'BRL').equals(Money.create(10, 'BRL'))).toBe(true);
  });

  it('compares dates by instant', () => {
    const a = Money.create(1, 'BRL', new Date('2026-01-01T00:00:00Z'));
    const b = Money.create(1, 'BRL', new Date('2026-01-01T00:00:00Z'));

    expect(a.equals(b)).toBe(true);
  });

  it('is not equal when props differ', () => {
    expect(Money.create(10, 'BRL').equals(Money.create(11, 'BRL'))).toBe(false);
  });

  it('is never equal to null or undefined', () => {
    const money = Money.create(10, 'BRL');

    expect(money.equals(null)).toBe(false);
    expect(money.equals(undefined)).toBe(false);
  });
});
