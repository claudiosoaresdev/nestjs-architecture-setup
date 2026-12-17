import type { MailerRepository } from '@/core/mailer/mailer-repository.js';
import type { EnvService } from '@/infrastructure/env/env.service.js';

import { EtherealMailerRepository } from './ethereal/ethereal-mailer-repository.js';
import { ResendMailerRepository } from './resend/resend-mailer-repository.js';
import { SmtpMailerRepository } from './smtp/smtp-mailer-repository.js';

/**
 * Strategy: escolhe o adapter de e-mail por `MAILER_PROVIDER`.
 *
 * - `ethereal` (default): desenvolvimento, caixa descartável;
 * - `smtp`: Nodemailer contra qualquer SMTP (dev com Mailpit, ou produção);
 * - `resend`: produção.
 *
 * Construção preguiçosa: só o adapter escolhido nasce, então a chave da
 * Resend nunca é exigida em máquina de desenvolvimento. O `default` cai no
 * Ethereal — errar a chave nunca manda e-mail real.
 */
export function createMailerRepository(env: EnvService): MailerRepository {
  const sender = {
    fromEmail: env.get('MAILER_FROM_EMAIL'),
    fromName: env.get('MAILER_FROM_NAME'),
  };

  switch (env.get('MAILER_PROVIDER')) {
    case 'resend':
      return new ResendMailerRepository({
        ...sender,
        apiKey: env.get('MAILER_RESEND_API_KEY') ?? '',
      });
    case 'smtp':
      return new SmtpMailerRepository({
        ...sender,
        host: env.get('MAILER_SMTP_HOST') ?? '',
        port: env.get('MAILER_SMTP_PORT') ?? 587,
        secure: env.get('MAILER_SMTP_SECURE'),
        user: env.get('MAILER_SMTP_USER'),
        pass: env.get('MAILER_SMTP_PASS'),
      });
    case 'ethereal':
    default:
      return new EtherealMailerRepository({
        ...sender,
        user: env.get('MAILER_ETHEREAL_USER'),
        pass: env.get('MAILER_ETHEREAL_PASS'),
      });
  }
}
