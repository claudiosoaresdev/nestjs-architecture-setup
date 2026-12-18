import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { CryptographyModule } from '@/infrastructure/cryptography/cryptography.module.js';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';

import { HealthController } from './controllers/health.controller.js';
import { HttpExceptionFilter } from './errors/http-exception.filter.js';

/**
 * A borda REST. Controllers são cascas finas: validam a entrada (Zod), chamam
 * o use case e traduzem o `Either` em status HTTP (`toHttpException`). Use
 * cases entram aqui como providers.
 */
@Module({
  imports: [DatabaseModule, CryptographyModule],
  controllers: [HealthController],
  providers: [
    // Envelope único de erro para a app inteira (inclui guards e rota inexistente)
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class HttpModule {}
