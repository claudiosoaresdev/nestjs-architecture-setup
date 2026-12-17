import { UniqueEntityID } from './unique-entity-id.js';

describe('UniqueEntityID', () => {
  it('generates distinct UUIDs', () => {
    const a = new UniqueEntityID();
    const b = new UniqueEntityID();

    expect(a.toValue()).not.toBe(b.toValue());
    expect(a.equals(b)).toBe(false);
  });

  it('reconstitutes an existing value', () => {
    const id = new UniqueEntityID('123');

    expect(id.toString()).toBe('123');
    expect(id.toValue()).toBe('123');
  });

  it('compares by value', () => {
    expect(new UniqueEntityID('x').equals(new UniqueEntityID('x'))).toBe(true);
  });
});
