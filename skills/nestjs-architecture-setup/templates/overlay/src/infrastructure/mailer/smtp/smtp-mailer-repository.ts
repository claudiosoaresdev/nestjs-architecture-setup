import { createTransport } from 'nodemailer';

import {
  type MailSender,
  NodemailerMailerRepository,
} from './nodemailer-mailer-repository.js';

export interface SmtpOptions extends MailSender {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
}

/** `MAILER_PROVIDER=smtp`: qualquer servidor SMTP (Mailpit, SES, Gmail...). */
export class SmtpMailerRepository extends NodemailerMailerRepository {
  constructor(options: SmtpOptions) {
    const { fromEmail, fromName, host, port, secure, user, pass } = options;

    super({ fromEmail, fromName }, () =>
      Promise.resolve(
        createTransport({
          host,
          port,
          secure,
          auth: user && pass ? { user, pass } : undefined,
        }),
      ),
    );
  }
}
