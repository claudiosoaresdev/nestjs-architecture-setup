import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

import { ZodValidationPipe } from './zod-validation.pipe.js';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(
    z.object({ name: z.string().min(1), age: z.coerce.number().int() }),
  );

  it('returns the parsed (and coerced) value', () => {
    expect(pipe.transform({ name: 'Ana', age: '30' })).toEqual({
      name: 'Ana',
      age: 30,
    });
  });

  it('throws 400 with field errors', () => {
    try {
      pipe.transform({ name: '', age: 'x' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        errors: { name: expect.any(Array), age: expect.any(Array) },
      });
    }
  });
});
