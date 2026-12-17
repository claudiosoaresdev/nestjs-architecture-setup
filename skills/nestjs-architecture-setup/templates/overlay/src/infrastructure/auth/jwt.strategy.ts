import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { EnvService } from '@/infrastructure/env/env.service.js';

import { decodeJwtKeyPair } from './jwt-keys.js';
import { type UserPayload, userPayloadSchema } from './user-payload.js';

/**
 * Verifica o access token: só `Authorization: Bearer`, só RS256.
 *
 * `algorithms: ['RS256']` é obrigatório — sem a lista o `jsonwebtoken` aceita o
 * algoritmo que o próprio token declara (`alg: none`, HS256 assinado com a
 * chave pública...).
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(env: EnvService) {
    const { publicKeyPem } = decodeJwtKeyPair(
      env.get('JWT_PRIVATE_KEY'),
      env.get('JWT_PUBLIC_KEY'),
    );

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: publicKeyPem,
      algorithms: ['RS256'],
    });
  }

  validate(payload: unknown): UserPayload {
    const result = userPayloadSchema.safeParse(payload);

    if (!result.success) {
      throw new UnauthorizedException();
    }

    return result.data;
  }
}
