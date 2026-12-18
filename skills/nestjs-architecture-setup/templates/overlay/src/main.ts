import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module.js';
import { EnvService } from './infrastructure/env/env.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Atrás do proxy/load balancer da hospedagem (Render, Fly, Nginx): confia em
  // UM salto, para `req.ip` ser o do cliente. `true` aceitaria um
  // X-Forwarded-For forjado; sem proxy na frente, remova (0 saltos).
  app.set('trust proxy', 1);

  // SIGTERM do orquestrador (Render, Docker) fecha Prisma e Redis com calma.
  app.enableShutdownHooks();

  await app.listen(app.get(EnvService).get('PORT'));
}

await bootstrap();
