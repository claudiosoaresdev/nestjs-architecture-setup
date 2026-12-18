import type { UseCaseError } from './use-case-error.js';

/**
 * Outra requisição gravou o recurso depois que ele foi lido: gravar a cópia
 * velha desfaria aquela mudança. O cliente relê e tenta de novo.
 */
export class ConcurrentUpdateError extends Error implements UseCaseError {
  constructor(message = 'The resource was changed by another request') {
    super(message);
    this.name = 'ConcurrentUpdateError';
  }
}
