import { ConcurrentUpdateError } from '@/core/errors/concurrent-update-error.js';
import { NotAllowedError } from '@/core/errors/not-allowed-error.js';
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error.js';

import { type ApiErrorCode, ApiException } from './api-exception.js';

type ErrorClass = abstract new (...args: never[]) => Error;

interface Mapping {
  status: number;
  code: ApiErrorCode;
  /** Mensagem fixa no lugar da do domínio (quando a do domínio seria um oráculo). */
  message?: string;
}

/**
 * A ÚNICA tabela erro de domínio → (status, code, mensagem). 422 quando o
 * pedido é bem-formado mas o domínio recusa o valor; 400 fica para schema.
 * Erro novo de um contexto entra aqui, com o code em `ApiErrorCode`.
 */
const MAPPINGS = new Map<ErrorClass, Mapping>([
  [NotAllowedError, { status: 403, code: 'FORBIDDEN' }],
  [ResourceNotFoundError, { status: 404, code: 'RESOURCE_NOT_FOUND' }],
  [ConcurrentUpdateError, { status: 409, code: 'CONCURRENT_UPDATE' }],
]);

/**
 * Traduz o `Left` de um use case:
 *
 *   if (result.isLeft()) throw toHttpException(result.value);
 *
 * Despacho pela classe exata (`error.constructor`), não por `instanceof`: erro
 * novo sem mapeamento não herda um status por acaso. Erro desconhecido é
 * relançado — o filtro global responde 500 `INTERNAL_ERROR` e loga a stack.
 */
export function toHttpException(error: Error): ApiException {
  const mapping = MAPPINGS.get(error.constructor as ErrorClass);

  if (!mapping) {
    throw error;
  }

  return new ApiException(
    mapping.status,
    mapping.code,
    mapping.message ?? error.message,
  );
}
