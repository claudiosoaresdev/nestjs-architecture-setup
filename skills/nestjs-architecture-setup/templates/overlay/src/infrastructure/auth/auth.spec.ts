import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { generateJwtKeys } from '@test/auth/generate-jwt-keys.js';
import { makeEnvService } from '@test/env/make-env.js';

import { JwtEncrypter } from '@/infrastructure/cryptography/jwt-encrypter.js';

import { createJwtOptions } from './auth.module.js';
import { JwtStrategy } from './jwt.strategy.js';

describe('JWT (RS256)', () => {
  const env = makeEnvService({
    ...generateJwtKeys(),
    JWT_EXPIRES_IN_SECONDS: 900,
  });
  const jwtService = new JwtService(createJwtOptions(env));
  const encrypter = new JwtEncrypter(jwtService);
  const strategy = new JwtStrategy(env);

  it('signs RS256 tokens that expire', async () => {
    const token = await encrypter.encrypt({ sub: 'user-1' });
    const [header] = token.split('.');
    const decoded = jwtService.decode<{
      sub: string;
      iat: number;
      exp: number;
    }>(token);

    expect(
      JSON.parse(Buffer.from(header, 'base64url').toString()),
    ).toMatchObject({ alg: 'RS256' });
    expect(decoded.sub).toBe('user-1');
    expect(decoded.exp - decoded.iat).toBe(900);
  });

  it('verifies a token it issued', async () => {
    const token = await encrypter.encrypt({ sub: 'user-1' });

    await expect(jwtService.verifyAsync(token)).resolves.toMatchObject({
      sub: 'user-1',
    });
  });

  it('rejects an HS256 token signed with the public key', async () => {
    const hs = new JwtService({ secret: 'public-key-as-secret' });
    const token = await hs.signAsync({ sub: 'attacker' });

    await expect(jwtService.verifyAsync(token)).rejects.toThrow();
  });

  it('accepts a well-formed payload in the strategy', () => {
    expect(strategy.validate({ sub: 'user-1', iat: 1 })).toEqual({
      sub: 'user-1',
    });
  });

  it('turns a malformed payload into 401', () => {
    expect(() => strategy.validate({ foo: 'bar' })).toThrow(
      UnauthorizedException,
    );
  });
});
