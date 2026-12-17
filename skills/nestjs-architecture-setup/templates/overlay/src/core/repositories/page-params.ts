/**
 * Parâmetros de paginação por número de página (1-based).
 *
 * Opcionais aqui e nunca significam "tudo": default e teto são aplicados por
 * `resolvePagination`. A borda HTTP recusa valores fora de forma antes.
 */
export interface PageParams {
  page?: number;
  limit?: number;
}

/**
 * `TFilters` é um tipo NOMEADO e fechado ao lado da port (`UserFilters`),
 * nunca `Record<string, unknown>`: filtro genérico vira linguagem de consulta
 * pública e expõe colunas que ninguém decidiu publicar.
 */
export type PageQuery<TFilters> = PageParams & {
  filters?: TFilters;
};
