import type { ArgumentMetadata, PipeTransform } from '@nestjs/common';
import { z, type ZodType } from 'zod';

import { ApiException, type ApiErrorDetails } from '../errors/api-exception.js';

/**
 * Valida (e transforma) body/query/param com um schema Zod:
 *
 *   @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserBody
 *
 * Falha vira 400 `VALIDATION_FAILED` com `details` campo → mensagens. Erro de
 * valor escalar (ex.: `?token=` ausente) é chaveado pelo nome do parâmetro.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown, metadata: ArgumentMetadata): T {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new ApiException(
        400,
        'VALIDATION_FAILED',
        'Validation failed',
        toDetails(result.error, metadata),
      );
    }

    return result.data;
  }
}

function toDetails(
  error: z.ZodError,
  metadata: ArgumentMetadata,
): ApiErrorDetails {
  const { formErrors, fieldErrors } = z.flattenError(error);
  const details: ApiErrorDetails = {};

  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      details[field] = messages as string[];
    }
  }

  if (formErrors.length > 0) {
    details[metadata.data ?? metadata.type] = formErrors;
  }

  return details;
}
