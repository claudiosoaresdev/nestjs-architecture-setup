import { ConcurrentUpdateError } from './concurrent-update-error.js';
import { NotAllowedError } from './not-allowed-error.js';
import { ResourceNotFoundError } from './resource-not-found-error.js';
import type { UseCaseError } from './use-case-error.js';

describe.each([
  [NotAllowedError, 'NotAllowedError', 'Not allowed'],
  [
    ConcurrentUpdateError,
    'ConcurrentUpdateError',
    'The resource was changed by another request',
  ],
  [ResourceNotFoundError, 'ResourceNotFoundError', 'Resource not found'],
])('%o', (ErrorClass, name, defaultMessage) => {
  it('is an Error usable as UseCaseError', () => {
    const error: UseCaseError = new ErrorClass();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ErrorClass);
    expect((error as Error).name).toBe(name);
  });

  it('has a generic default message', () => {
    expect(new ErrorClass().message).toBe(defaultMessage);
  });

  it('accepts a specific message', () => {
    expect(new ErrorClass('custom').message).toBe('custom');
  });
});
