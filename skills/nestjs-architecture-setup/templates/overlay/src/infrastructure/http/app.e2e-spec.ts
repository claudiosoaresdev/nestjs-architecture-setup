import { Controller, Get, type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createTestApp } from '@test/e2e/create-test-app.js';
import request from 'supertest';

import { Encrypter } from '@/core/cryptography/encrypter.js';
import { CurrentUser } from '@/infrastructure/auth/current-user.decorator.js';
import type { UserPayload } from '@/infrastructure/auth/user-payload.js';

/** Rota protegida SÓ deste teste: prova o guard global sem rota de domínio. */
@Controller('probe')
class ProbeController {
  @Get('me')
  me(@CurrentUser() user: UserPayload) {
    return user;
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

  it('protects every route by default (401 without token)', async () => {
    const response = await request(app.getHttpServer()).get('/probe/me');

    expect(response.status).toBe(401);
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

    expect(response.status).toBe(401);
  });

  it('refuses a valid signature with a malformed payload', async () => {
    const token = await encrypter.encrypt({ foo: 'bar' });

    const response = await request(app.getHttpServer())
      .get('/probe/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});
