import {
  type ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

import { ApiException } from './api-exception.js';
import { HttpExceptionFilter } from './http-exception.filter.js';

function fakeHost() {
  const res = {
    statusCode: 0,
    headers: {} as Record<string, string>,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    setHeader(name: string, value: string) {
      this.headers[name] = value;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => ({}) }),
  } as unknown as ArgumentsHost;

  return { host, res };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();
  const render = (exception: unknown) => {
    const { host, res } = fakeHost();
    filter.catch(exception, host);
    return res;
  };

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders an ApiException with its code and details', () => {
    const res = render(
      new ApiException(400, 'VALIDATION_FAILED', 'Validation failed', {
        email: ['Required'],
      }),
    );

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      details: { email: ['Required'] },
    });
  });

  it('omits details when there are none', () => {
    const res = render(new ApiException(404, 'RESOURCE_NOT_FOUND', 'Gone'));

    expect(res.body).toEqual({
      statusCode: 404,
      code: 'RESOURCE_NOT_FOUND',
      message: 'Gone',
    });
  });

  it('renders a guard UnauthorizedException as UNAUTHENTICATED with WWW-Authenticate', () => {
    const res = render(new UnauthorizedException());

    expect(res.statusCode).toBe(401);
    expect(res.headers['WWW-Authenticate']).toBe('Bearer');
    expect(res.body).toEqual({
      statusCode: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required',
    });
  });

  it('sets WWW-Authenticate on a 401 ApiException too', () => {
    const res = render(
      new ApiException(401, 'UNAUTHENTICATED', 'Session expired'),
    );

    expect(res.headers['WWW-Authenticate']).toBe('Bearer');
  });

  it('renders a policy ForbiddenException as FORBIDDEN', () => {
    expect(render(new ForbiddenException()).body).toEqual({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'Forbidden',
    });
  });

  it('renders the unknown-route NotFoundException as RESOURCE_NOT_FOUND', () => {
    expect(render(new NotFoundException('Cannot GET /nope')).body).toEqual({
      statusCode: 404,
      code: 'RESOURCE_NOT_FOUND',
      message: 'Cannot GET /nope',
    });
  });

  it('renders a plain BadRequestException as VALIDATION_FAILED', () => {
    expect(render(new BadRequestException('bad')).body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
    });
  });

  it('renders a body-parser JSON syntax error as VALIDATION_FAILED', () => {
    const error = Object.assign(new SyntaxError('Unexpected token'), {
      status: 400,
      type: 'entity.parse.failed',
    });

    expect(render(error).body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'Malformed JSON body',
    });
  });

  const httpError = (
    message: string,
    props: { status: number; type: string; expose?: boolean },
  ) => Object.assign(new Error(message), { expose: true, ...props });

  it.each([
    ['entity.verify.failed', 'Validation failed'],
    ['request.size.invalid', 'Validation failed'],
  ])('renders a 400 %s as VALIDATION_FAILED', (type, message) => {
    expect(render(httpError('x', { status: 400, type })).body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message,
    });
  });

  it.each<[string, number, string]>([
    ['charset.unsupported', 415, 'REQUEST_REJECTED'],
    ['encoding.unsupported', 415, 'REQUEST_REJECTED'],
    ['parameters.too.many', 413, 'PAYLOAD_TOO_LARGE'],
    ['entity.too.large', 413, 'PAYLOAD_TOO_LARGE'],
    ['request.aborted', 400, 'REQUEST_REJECTED'],
  ])(
    'keeps the status of a body-parser %s (%i %s) without logging it',
    (type, status, code) => {
      const res = render(
        httpError('unsupported charset "LATIN1"', { status, type }),
      );

      expect(res.statusCode).toBe(status);
      expect(res.body).toMatchObject({ statusCode: status, code });
      expect(JSON.stringify(res.body)).not.toContain('LATIN1');
      expect(Logger.prototype.error).not.toHaveBeenCalled();
    },
  );

  it('recognises an http-errors 4xx even without expose', () => {
    const error = httpError('x', { status: 415, type: 'charset.unsupported' });
    delete (error as { expose?: boolean }).expose;

    expect(render(error).statusCode).toBe(415);
  });

  it('treats a 5xx http-error as unexpected (500, logged)', () => {
    const res = render(httpError('x', { status: 502, type: 'upstream' }));

    expect(res.body).toMatchObject({ statusCode: 500, code: 'INTERNAL_ERROR' });
    expect(Logger.prototype.error).toHaveBeenCalled();
  });

  it('keeps a 503 as SERVICE_UNAVAILABLE without leaking its payload', () => {
    const res = render(new ServiceUnavailableException({ status: 'error' }));

    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Service unavailable',
    });
  });

  it('hides an unknown error behind 500 INTERNAL_ERROR and logs it', () => {
    const error = new Error('db password is hunter2');

    const res = render(error);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
    expect(Logger.prototype.error).toHaveBeenCalledWith(
      error.message,
      error.stack,
    );
  });
});
