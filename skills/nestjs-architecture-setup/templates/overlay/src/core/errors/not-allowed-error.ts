import type { UseCaseError } from './use-case-error.js';

/** A operação existe, mas quem pediu não pode executá-la. */
export class NotAllowedError extends Error implements UseCaseError {
  constructor(message = 'Not allowed') {
    super(message);
    this.name = 'NotAllowedError';
  }
}
