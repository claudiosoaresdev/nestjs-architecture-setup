import type { UseCaseError } from './use-case-error.js';

/** O recurso pedido não existe. */
export class ResourceNotFoundError extends Error implements UseCaseError {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'ResourceNotFoundError';
  }
}
