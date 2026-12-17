import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, type JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { EnvService } from '@/infrastructure/env/env.service.js';

import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { decodeJwtKeyPair } from './jwt-keys.js';

/** Opções de assinatura (EMISSÃO). A verificação mora na `JwtStrategy`. */
export function createJwtOptions(env: EnvService): JwtModuleOptions {
  const { privateKeyPem, publicKeyPem } = decodeJwtKeyPair(
    env.get('JWT_PRIVATE_KEY'),
    env.get('JWT_PUBLIC_KEY'),
  );

  return {
    privateKey: privateKeyPem,
    publicKey: publicKeyPem,
    signOptions: {
      algorithm: 'RS256',
      expiresIn: env.get('JWT_EXPIRES_IN_SECONDS'),
    },
    verifyOptions: { algorithms: ['RS256'] },
  };
}

/**
 * Autenticação: estratégia JWT (RS256) e guard global FECHADO por padrão —
 * rota aberta precisa de `@Public()`.
 *
 * O `JwtModule` é `global` para o `CryptographyModule` emitir tokens pela port
 * `Encrypter` sem importar este módulo.
 */
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      global: true,
      inject: [EnvService],
      useFactory: createJwtOptions,
    }),
  ],
  providers: [JwtStrategy, { provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AuthModule {}
