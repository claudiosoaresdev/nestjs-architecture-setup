/**
 * Retorno único de toda listagem paginada.
 *
 * `totalItems` conta o MESMO conjunto que `items` percorre (mesmo `where`), e
 * `totalPages` é zero quando não há itens.
 */
export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}
