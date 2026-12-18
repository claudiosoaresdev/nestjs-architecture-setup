import { HttpException } from '@nestjs/common';

/**
 * Códigos estáveis do contrato de erro: o cliente decide por eles, não pela
 * mensagem. Cada contexto acrescenta os seus aqui (ex.: `EMAIL_ALREADY_IN_USE`)
 * junto com a linha correspondente em `to-http-exception.ts`.
 */
export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'RESOURCE_NOT_FOUND'
  | 'CONCURRENT_UPDATE'
  | 'PAYLOAD_TOO_LARGE'
  | 'REQUEST_REJECTED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export type ApiErrorDetails = Record<string, string[]>;

/** Envelope de TODA resposta de erro da API. */
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: ApiErrorDetails;
}

/**
 * HttpException que já carrega o `code` do contrato (e, na validação, os
 * campos com problema). O `HttpExceptionFilter` só a renderiza.
 */
export class ApiException extends HttpException {
  constructor(
    status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: ApiErrorDetails,
  ) {
    super({ statusCode: status, code, message, details }, status);
    this.message = message;
  }
}
