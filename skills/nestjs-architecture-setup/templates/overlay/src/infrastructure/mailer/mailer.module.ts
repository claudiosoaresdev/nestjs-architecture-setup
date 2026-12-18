import { Global, Module } from '@nestjs/common';

import { MailerRepository } from '@/core/mailer/mailer-repository.js';
import { TemplateRenderer } from '@/core/mailer/template-renderer.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

import { createMailerRepository } from './create-mailer-repository.js';
import { HandlebarsTemplateRenderer } from './handlebars/handlebars-template-renderer.js';

/**
 * Liga a port `MailerRepository` ao adapter escolhido por `MAILER_PROVIDER`
 * (ethereal | smtp | resend) e a port `TemplateRenderer` aos `.hbs` de
 * `./templates`. `@Global()`: e-mail é capacidade do shared kernel.
 */
@Global()
@Module({
  providers: [
    {
      provide: MailerRepository,
      inject: [EnvService],
      useFactory: createMailerRepository,
    },
    // Factory: o construtor aceita outro diretório (testes) e o DI não deve
    // tentar resolver esse parâmetro.
    {
      provide: TemplateRenderer,
      useFactory: () => new HandlebarsTemplateRenderer(),
    },
  ],
  exports: [MailerRepository, TemplateRenderer],
})
export class MailerModule {}
