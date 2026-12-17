import {
  createTestAccount,
  createTransport,
  getTestMessageUrl,
  type SentMessageInfo,
} from 'nodemailer';

import type { SendMailResult } from '@/core/mailer/mailer-repository.js';

import {
  type MailSender,
  NodemailerMailerRepository,
} from '../smtp/nodemailer-mailer-repository.js';

export interface EtherealOptions extends MailSender {
  /** Conta fixa; sem ela, uma conta descartável é criada no 1º envio. */
  user?: string;
  pass?: string;
}

/**
 * `MAILER_PROVIDER=ethereal` (default de desenvolvimento): caixa descartável
 * do Ethereal. Nada chega a um destinatário real; cada envio loga o link de
 * pré-visualização.
 */
export class EtherealMailerRepository extends NodemailerMailerRepository {
  constructor(options: EtherealOptions) {
    super(
      { fromEmail: options.fromEmail, fromName: options.fromName },
      async () => {
        const auth =
          options.user && options.pass
            ? { user: options.user, pass: options.pass }
            : await createTestAccount();

        return createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: { user: auth.user, pass: auth.pass },
        });
      },
    );
  }

  protected extraResult(info: unknown): Partial<SendMailResult> {
    const previewUrl = getTestMessageUrl(info as SentMessageInfo);

    if (!previewUrl) {
      return {};
    }

    this.logger.log(`E-mail preview: ${previewUrl}`);

    return { previewUrl };
  }
}
