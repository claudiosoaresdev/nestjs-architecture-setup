import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateEnv } from './env.js';
import { EnvService } from './env.service.js';

/**
 * Configuração validada na subida. `@Global()`: config é cross-cutting.
 *
 * Lê `.env` e o que já estiver no processo (o processo vence). Em teste o
 * arquivo é IGNORADO: o `setup-e2e.ts` já pôs o `.env.test` no processo, e
 * uma chave esquecida no `.env` de dev não pode vazar para a suíte.
 */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnv,
    }),
  ],
  providers: [EnvService],
  exports: [EnvService],
})
export class EnvModule {}
