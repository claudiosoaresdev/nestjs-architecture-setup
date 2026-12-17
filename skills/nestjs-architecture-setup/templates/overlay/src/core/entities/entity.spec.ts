import { Entity } from './entity.js';
import { UniqueEntityID } from './unique-entity-id.js';

class Sample extends Entity<{ name: string }> {
  static create(props: { name: string }, id?: UniqueEntityID) {
    return new Sample(props, id);
  }

  get name() {
    return this.props.name;
  }
}

describe('Entity', () => {
  it('generates an id when none is given', () => {
    const entity = Sample.create({ name: 'a' });

    expect(entity.id).toBeInstanceOf(UniqueEntityID);
    expect(entity.id.toString()).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('keeps the given id', () => {
    const id = new UniqueEntityID('fixed-id');

    expect(Sample.create({ name: 'a' }, id).id.toValue()).toBe('fixed-id');
  });

  it('compares by id value, not by reference', () => {
    const a = Sample.create({ name: 'a' }, new UniqueEntityID('same'));
    const b = Sample.create({ name: 'b' }, new UniqueEntityID('same'));
    const c = Sample.create({ name: 'a' });

    expect(a.equals(a)).toBe(true);
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
