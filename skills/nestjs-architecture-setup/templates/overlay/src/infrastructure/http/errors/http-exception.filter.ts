import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

import {
  type ApiErrorBody,
  type ApiErrorCode,
  ApiException,
} from './api-exception.js';

interface Fallback {
  code: ApiErrorCode;
  message: string;
}

/**
 * Exceptions que não nascem como ApiException (guards, rota inexistente,
 * health): o status decide o code. Mensagem fixa nossa, exceto o 404 de rota,
 * cujo "Cannot GET /x" ajuda o cliente e não vaza nada.
 */
const FALLBACKS: Partial<Record<number, Fallback>> = {
  400: { code: 'VALIDATION_FAILED', message: 'Validation failed' },
  401: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
  403: { code: 'FORBIDDEN', message: 'Forbidden' },
  404: { code: 'RESOURCE_NOT_FOUND', message: 'Resource not found' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload too large' },
  503: { code: 'SERVICE_UNAVAILABLE', message: 'Service unavailable' },
};

const REQUEST_REJECTED: Fallback = {
  code: 'REQUEST_REJECTED',
  message: 'Request rejected',
};

const INTERNAL_ERROR: ApiErrorBody = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  code: 'INTERNAL_ERROR',
  message: 'Internal server error',
};

interface ClientHttpError extends Error {
  status: number;
  type: string;
}

/**
 * Erro no estilo `http-errors` que body-parser/raw-body lançam antes do
 * controller (JSON quebrado, charset/encoding não suportado, corpo grande…).
 * Não é HttpException, mas é culpa do cliente: mantém o status 4xx.
 */
function isClientHttpError(exception: unknown): exception is ClientHttpError {
  const candidate = exception as Partial<ClientHttpError>;

  return (
    exception instanceof Error &&
    typeof candidate.type === 'string' &&
    typeof candidate.status === 'number' &&
    // Só 4xx: um 5xx (mesmo com `expose`) segue para o 500 genérico logado
    candidate.status >= 400 &&
    candidate.status < 500
  );
}

/** Corpo ilegível: aí sim é falha de validação do pedido. */
const MALFORMED_BODY_TYPES = new Set([
  'entity.parse.failed',
  'entity.verify.failed',
  'request.size.invalid',
]);

/**
 * Filtro global: TODA resposta de erro sai como
 * `{ statusCode, code, message, details? }`. Erro que não é HTTP vira 500
 * sem detalhe nenhum para o cliente; o original vai para o log.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);

    // RFC 7235: 401 diz ao cliente qual esquema de autenticação usar
    if (body.statusCode === 401) {
      response.setHeader('WWW-Authenticate', 'Bearer');
    }

    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ApiErrorBody {
    if (exception instanceof ApiException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        ...(exception.details ? { details: exception.details } : {}),
      };
    }

    if (isClientHttpError(exception)) {
      return this.fromClientHttpError(exception);
    }

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500 && status !== 503) {
      this.logUnexpected(exception);
      return INTERNAL_ERROR;
    }

    const fallback = FALLBACKS[status] ?? REQUEST_REJECTED;
    const message =
      status === 404 && exception instanceof HttpException
        ? exception.message
        : fallback.message;

    return { statusCode: status, code: fallback.code, message };
  }

  private fromClientHttpError(error: ClientHttpError): ApiErrorBody {
    if (error.status === 400 && MALFORMED_BODY_TYPES.has(error.type)) {
      return {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message:
          error.type === 'entity.parse.failed'
            ? 'Malformed JSON body'
            : 'Validation failed',
      };
    }

    // A mensagem do body-parser ecoa cabeçalhos do cliente: usa a nossa
    const fallback =
      error.status === 400
        ? REQUEST_REJECTED
        : (FALLBACKS[error.status] ?? REQUEST_REJECTED);

    return {
      statusCode: error.status,
      code: fallback.code,
      message: fallback.message,
    };
  }

  private logUnexpected(exception: unknown): void {
    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error(String(exception));
    }
  }
}
