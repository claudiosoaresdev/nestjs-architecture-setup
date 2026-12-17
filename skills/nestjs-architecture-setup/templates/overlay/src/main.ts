import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { EnvService } from './infrastructure/env/env.service.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // SIGTERM do orquestrador (Render, Docker) fecha Prisma e Redis com calma.
  app.enableShutdownHooks();

  await app.listen(app.get(EnvService).get('PORT'));
}

await bootstrap();
