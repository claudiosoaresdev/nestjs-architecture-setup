import { WatchedList } from './watched-list.js';

class NumberList extends WatchedList<number> {
  constructor(initial?: number[]) {
    super(initial);
  }

  compareItems(a: number, b: number): boolean {
    return a === b;
  }
}

describe('WatchedList', () => {
  it('starts with the initial items and no diff', () => {
    const list = new NumberList([1, 2, 3]);

    expect(list.getItems()).toEqual([1, 2, 3]);
    expect(list.getNewItems()).toEqual([]);
    expect(list.getRemovedItems()).toEqual([]);
  });

  it('tracks added items', () => {
    const list = new NumberList([1, 2]);

    list.add(3);

    expect(list.getItems()).toEqual([1, 2, 3]);
    expect(list.getNewItems()).toEqual([3]);
  });

  it('tracks removed items', () => {
    const list = new NumberList([1, 2, 3]);

    list.remove(2);

    expect(list.getItems()).toEqual([1, 3]);
    expect(list.getRemovedItems()).toEqual([2]);
  });

  it('adding back a removed item cancels the removal', () => {
    const list = new NumberList([1, 2, 3]);

    list.remove(2);
    list.add(2);

    expect(list.getItems()).toEqual([1, 3, 2]);
    expect(list.getRemovedItems()).toEqual([]);
    expect(list.getNewItems()).toEqual([]);
  });

  it('removing a new item cancels the addition', () => {
    const list = new NumberList([1, 2]);

    list.add(3);
    list.remove(3);

    expect(list.getNewItems()).toEqual([]);
    expect(list.getRemovedItems()).toEqual([]);
  });

  it('ignores the removal of an item that never existed', () => {
    const list = new NumberList([1]);

    list.remove(9);

    expect(list.getRemovedItems()).toEqual([]);
  });

  it('computes the diff against the initial snapshot on update', () => {
    const list = new NumberList([1, 2, 3]);

    list.add(4);
    list.update([1, 3, 5]);

    expect(list.getItems()).toEqual([1, 3, 5]);
    expect(list.getNewItems()).toEqual([5]);
    expect(list.getRemovedItems()).toEqual([2]);
  });

  it('reports existence of current items', () => {
    const list = new NumberList([1]);

    expect(list.exists(1)).toBe(true);
    expect(list.exists(2)).toBe(false);
  });
});
