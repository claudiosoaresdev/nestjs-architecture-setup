import { Global, Module } from '@nestjs/common';

import { MailerRepository } from '@/core/mailer/mailer-repository.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

import { createMailerRepository } from './create-mailer-repository.js';

/**
 * Liga a port `MailerRepository` ao adapter escolhido por `MAILER_PROVIDER`
 * (ethereal | smtp | resend). `@Global()`: e-mail é capacidade do shared
 * kernel.
 */
@Global()
@Module({
  providers: [
    {
      provide: MailerRepository,
      inject: [EnvService],
      useFactory: createMailerRepository,
    },
  ],
  exports: [MailerRepository],
})
export class MailerModule {}
