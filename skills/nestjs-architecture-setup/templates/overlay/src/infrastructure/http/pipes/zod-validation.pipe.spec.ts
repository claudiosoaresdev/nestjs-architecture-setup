import { z } from 'zod';

import { ApiException } from '../errors/api-exception.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(
    z.object({ name: z.string().min(1), age: z.coerce.number().int() }),
  );

  const failure = (run: () => unknown) => {
    try {
      run();
    } catch (error) {
      return error as ApiException;
    }
    return expect.unreachable();
  };

  it('returns the parsed (and coerced) value', () => {
    expect(
      pipe.transform({ name: 'Ana', age: '30' }, { type: 'body' }),
    ).toEqual({ name: 'Ana', age: 30 });
  });

  it('throws 400 VALIDATION_FAILED with field errors as details', () => {
    const error = failure(() =>
      pipe.transform({ name: '', age: 'x' }, { type: 'body' }),
    );

    expect(error).toBeInstanceOf(ApiException);
    expect(error.getStatus()).toBe(400);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.details).toEqual({
      name: expect.any(Array),
      age: expect.any(Array),
    });
  });

  it('keys a scalar failure by the parameter name', () => {
    const error = failure(() =>
      new ZodValidationPipe(z.string().min(1)).transform(undefined, {
        type: 'query',
        data: 'token',
      }),
    );

    expect(error.details).toEqual({ token: expect.any(Array) });
  });
});
