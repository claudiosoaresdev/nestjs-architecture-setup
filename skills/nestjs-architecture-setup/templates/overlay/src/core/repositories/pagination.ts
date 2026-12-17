import type { Page } from './page.js';
import type { PageParams } from './page-params.js';

/**
 * Limites de paginação são CONSTANTES, nunca variável de ambiente: teto
 * configurável é como um ambiente fica mais permissivo sem ninguém perceber.
 */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const FIRST_PAGE = 1;
/** `page` vira OFFSET; um número absurdo faria o banco percorrer milhões. */
export const MAX_PAGE_NUMBER = 1_000_000;

/** Última barreira: entrada inválida cai no default, nunca em "tudo". */
export function normalizePageSize(limit: number | undefined): number {
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.min(limit, MAX_PAGE_SIZE);
}

export function normalizePageNumber(page: number | undefined): number {
  if (
    typeof page !== 'number' ||
    !Number.isInteger(page) ||
    page < FIRST_PAGE
  ) {
    return FIRST_PAGE;
  }

  return Math.min(page, MAX_PAGE_NUMBER);
}

export interface ResolvedPagination {
  page: number;
  limit: number;
  /** OFFSET */
  skip: number;
  /** LIMIT */
  take: number;
}

/** A única aritmética de `skip`/`take` do projeto. */
export function resolvePagination(params: PageParams = {}): ResolvedPagination {
  const limit = normalizePageSize(params.limit);
  const page = normalizePageNumber(params.page);

  return { page, limit, skip: (page - 1) * limit, take: limit };
}

/** `page` é ecoado, nunca ajustado: página fora da faixa volta vazia. */
export function buildPage<T>(
  items: T[],
  {
    page,
    limit,
    totalItems,
  }: { page: number; limit: number; totalItems: number },
): Page<T> {
  return {
    items,
    page,
    limit,
    totalItems,
    totalPages: Math.ceil(totalItems / limit),
  };
}
