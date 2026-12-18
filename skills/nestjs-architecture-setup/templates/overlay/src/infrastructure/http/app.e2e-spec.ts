import {
  Body,
  Controller,
  Get,
  type INestApplication,
  Logger,
  Post,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createTestApp } from '@test/e2e/create-test-app.js';
import { expectApiError } from '@test/e2e/expect-api-error.js';
import request from 'supertest';
import { z } from 'zod';

import { Encrypter } from '@/core/cryptography/encrypter.js';
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error.js';
import { CurrentUser } from '@/infrastructure/auth/current-user.decorator.js';
import { Public } from '@/infrastructure/auth/public.decorator.js';
import type { UserPayload } from '@/infrastructure/auth/user-payload.js';

import type { ApiErrorBody } from './errors/api-exception.js';
import { toHttpException } from './errors/to-http-exception.js';
import { ZodValidationPipe } from './pipes/zod-validation.pipe.js';

const echoSchema = z.object({ name: z.string().min(1) });

/** Rotas SÓ deste teste: provam guard e envelope de erro sem rota de domínio. */
@Controller('probe')
class ProbeController {
  @Get('me')
  me(@CurrentUser() user: UserPayload) {
    return user;
  }

  @Public()
  @Post('echo')
  echo(
    @Body(new ZodValidationPipe(echoSchema)) body: z.infer<typeof echoSchema>,
  ) {
    return body;
  }

  @Public()
  @Get('missing')
  missing() {
    throw toHttpException(new ResourceNotFoundError());
  }

  @Public()
  @Get('boom')
  boom() {
    throw new Error('db password is hunter2');
  }
}

describe('App (e2e)', () => {
  let app: INestApplication;
  let encrypter: Encrypter;

  beforeAll(async () => {
    ({ app } = await createTestApp({ controllers: [ProbeController] }));
    encrypter = app.get(Encrypter);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health is public and checks the database', async () => {
    const response = await request(app.getHttpServer()).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('protects every route by default (401 UNAUTHENTICATED without token)', async () => {
    const response = await request(app.getHttpServer()).get('/probe/me');

    expectApiError(response, 401, 'UNAUTHENTICATED');
    expect(response.body).toEqual({
      statusCode: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required',
    });
  });

  it('answers an unknown route with 404 RESOURCE_NOT_FOUND', async () => {
    const response = await request(app.getHttpServer()).get('/nope');

    expectApiError(response, 404, 'RESOURCE_NOT_FOUND');
  });

  it('answers a schema failure with 400 VALIDATION_FAILED and the fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/probe/echo')
      .send({ name: '' });

    expectApiError(response, 400, 'VALIDATION_FAILED');
    expect((response.body as ApiErrorBody).details).toEqual({
      name: expect.any(Array),
    });
  });

  it('answers a malformed JSON body with 400 VALIDATION_FAILED', async () => {
    const response = await request(app.getHttpServer())
      .post('/probe/echo')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    // O Nest pode entregar o erro do body-parser já como BadRequestException
    // (mensagem genérica) ou cru (`entity.parse.failed`): o code é o mesmo
    expectApiError(response, 400, 'VALIDATION_FAILED');
  });

  it('answers an unsupported request charset with 415 REQUEST_REJECTED', async () => {
    const response = await request(app.getHttpServer())
      .post('/probe/echo')
      .set('Content-Type', 'application/json; charset=latin1')
      .send('{"name":"Ana"}');

    expectApiError(response, 415, 'REQUEST_REJECTED');
  });

  it('maps a domain error through toHttpException', async () => {
    const response = await request(app.getHttpServer()).get('/probe/missing');

    expectApiError(response, 404, 'RESOURCE_NOT_FOUND');
  });

  it('hides an unexpected error behind 500 INTERNAL_ERROR', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    const response = await request(app.getHttpServer()).get('/probe/boom');

    expectApiError(response, 500, 'INTERNAL_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('hunter2');
    // O original vai para o log, não para o cliente
    expect(log).toHaveBeenCalledWith(
      'db password is hunter2',
      expect.any(String),
    );
    log.mockRestore();
  });

  it('accepts a token issued by the Encrypter port', async () => {
    const token = await encrypter.encrypt({ sub: 'user-1' });

    const response = await request(app.getHttpServer())
      .get('/probe/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ sub: 'user-1' });
  });

  it('refuses an HS256 token (algorithm confusion)', async () => {
    const forged = await new JwtService({ secret: 'x' }).signAsync({
      sub: 'attacker',
    });

    const response = await request(app.getHttpServer())
      .get('/probe/me')
      .set('Authorization', `Bearer ${forged}`);

    expectApiError(response, 401, 'UNAUTHENTICATED');
  });

  it('refuses a valid signature with a malformed payload', async () => {
    const token = await encrypter.encrypt({ foo: 'bar' });

    const response = await request(app.getHttpServer())
      .get('/probe/me')
      .set('Authorization', `Bearer ${token}`);

    expectApiError(response, 401, 'UNAUTHENTICATED');
  });
});
