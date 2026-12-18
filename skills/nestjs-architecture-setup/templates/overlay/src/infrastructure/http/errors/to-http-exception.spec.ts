import { ConcurrentUpdateError } from '@/core/errors/concurrent-update-error.js';
import { NotAllowedError } from '@/core/errors/not-allowed-error.js';
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error.js';

import { ApiException } from './api-exception.js';
import { toHttpException } from './to-http-exception.js';

describe('toHttpException', () => {
  it.each<[Error, number, string, string]>([
    [new NotAllowedError(), 403, 'FORBIDDEN', 'Not allowed'],
    [
      new ResourceNotFoundError(),
      404,
      'RESOURCE_NOT_FOUND',
      'Resource not found',
    ],
    [
      new ConcurrentUpdateError(),
      409,
      'CONCURRENT_UPDATE',
      new ConcurrentUpdateError().message,
    ],
  ])('maps %o to %i %s', (error, status, code, message) => {
    const exception = toHttpException(error);

    expect(exception).toBeInstanceOf(ApiException);
    expect(exception.getStatus()).toBe(status);
    expect(exception.code).toBe(code);
    expect(exception.message).toBe(message);
  });

  it('keeps the specific message of the domain error', () => {
    expect(
      toHttpException(new ResourceNotFoundError('No such file')).message,
    ).toBe('No such file');
  });

  it('rethrows an unknown error so the filter answers 500', () => {
    const error = new Error('boom');

    expect(() => toHttpException(error)).toThrow(error);
  });

  it('does not match a subclass by inheritance', () => {
    class OtherError extends ResourceNotFoundError {}

    expect(() => toHttpException(new OtherError())).toThrow(OtherError);
  });
});
