import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { z, type ZodType } from 'zod';

/**
 * Valida (e transforma) body/query/param com um schema Zod:
 *
 *   @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserBody
 *
 * Erro vira 400 com os issues achatados por campo.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        statusCode: 400,
        errors: z.flattenError(result.error).fieldErrors,
      });
    }

    return result.data;
  }
}
