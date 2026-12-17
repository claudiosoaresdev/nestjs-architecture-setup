import {
  buildPage,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_NUMBER,
  MAX_PAGE_SIZE,
  normalizePageNumber,
  normalizePageSize,
  resolvePagination,
} from './pagination.js';

describe('pagination', () => {
  describe('normalizePageSize', () => {
    it.each([undefined, 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
      'falls back to the default for %s',
      (value) => {
        expect(normalizePageSize(value)).toBe(DEFAULT_PAGE_SIZE);
      },
    );

    it('caps at the maximum', () => {
      expect(normalizePageSize(MAX_PAGE_SIZE + 1)).toBe(MAX_PAGE_SIZE);
    });

    it('keeps a valid size', () => {
      expect(normalizePageSize(10)).toBe(10);
    });
  });

  describe('normalizePageNumber', () => {
    it.each([undefined, 0, -3, 2.5])('falls back to page 1 for %s', (value) => {
      expect(normalizePageNumber(value)).toBe(1);
    });

    it('caps at the maximum page number', () => {
      expect(normalizePageNumber(MAX_PAGE_NUMBER + 1)).toBe(MAX_PAGE_NUMBER);
    });
  });

  it('resolves skip and take', () => {
    expect(resolvePagination({ page: 3, limit: 10 })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
      take: 10,
    });
  });

  it('resolves defaults when nothing is given', () => {
    expect(resolvePagination()).toEqual({
      page: 1,
      limit: DEFAULT_PAGE_SIZE,
      skip: 0,
      take: DEFAULT_PAGE_SIZE,
    });
  });

  it('builds a page with total pages rounded up', () => {
    expect(buildPage([1, 2], { page: 1, limit: 2, totalItems: 5 })).toEqual({
      items: [1, 2],
      page: 1,
      limit: 2,
      totalItems: 5,
      totalPages: 3,
    });
  });

  it('has zero total pages when empty and echoes an out-of-range page', () => {
    expect(buildPage([], { page: 9, limit: 20, totalItems: 0 })).toMatchObject({
      page: 9,
      totalPages: 0,
    });
  });
});
