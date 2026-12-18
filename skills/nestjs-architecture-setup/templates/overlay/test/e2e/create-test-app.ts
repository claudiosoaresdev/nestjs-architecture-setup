import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '@/app.module.js';
import { MailerRepository } from '@/core/mailer/mailer-repository.js';

import { FakeMailerRepository } from '../mailer/fake-mailer-repository.js';

export interface TestApp {
  app: INestApplication;
  mailer: FakeMailerRepository;
}

/**
 * Sobe o `AppModule` INTEIRO (mesmos guards e módulos de produção) contra o
 * banco exclusivo do arquivo. Só o e-mail é dublado: nenhum teste fala com o
 * Ethereal.
 */
export async function createTestApp(
  options: {
    controllers?: Type[];
    /** Roda ANTES do `init()`: rotas registradas depois caem no 404 do Nest. */
    configure?: (app: INestApplication) => void;
  } = {},
): Promise<TestApp> {
  const mailer = new FakeMailerRepository();

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  })
    .overrideProvider(MailerRepository)
    .useValue(mailer)
    .compile();

  const app = moduleRef.createNestApplication();
  options.configure?.(app);
  await app.init();

  return { app, mailer };
}
