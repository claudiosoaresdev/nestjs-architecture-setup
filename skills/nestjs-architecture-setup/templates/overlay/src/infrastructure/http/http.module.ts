import { Module } from '@nestjs/common';

import { CryptographyModule } from '@/infrastructure/cryptography/cryptography.module.js';
import { DatabaseModule } from '@/infrastructure/database/database.module.js';

import { HealthController } from './controllers/health.controller.js';

/**
 * A borda REST. Controllers são cascas finas: validam a entrada (Zod), chamam
 * o use case e traduzem o `Either` em status HTTP. Use cases entram aqui como
 * providers.
 */
@Module({
  imports: [DatabaseModule, CryptographyModule],
  controllers: [HealthController],
})
export class HttpModule {}
