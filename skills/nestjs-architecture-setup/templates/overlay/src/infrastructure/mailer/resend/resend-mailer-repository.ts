import { Resend } from 'resend';

import {
  MailerRepository,
  type SendMailParams,
  type SendMailResult,
} from '@/core/mailer/mailer-repository.js';

import type { MailSender } from '../smtp/nodemailer-mailer-repository.js';

export interface ResendOptions extends MailSender {
  apiKey: string;
}

/** `MAILER_PROVIDER=resend`: provedor de produção (API HTTP da Resend). */
export class ResendMailerRepository extends MailerRepository {
  private readonly from: string;

  constructor(
    options: ResendOptions,
    private readonly client: Pick<Resend, 'emails'> = new Resend(
      options.apiKey,
    ),
  ) {
    super();
    this.from = `${options.fromName} <${options.fromEmail}>`;
  }

  async send(params: SendMailParams): Promise<SendMailResult> {
    const { data, error } = await this.client.emails.send({
      from: this.from,
      to: params.to,
      replyTo: params.replyTo,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (error || !data) {
      throw new Error(
        `Resend failed to send e-mail: ${error?.message ?? 'no data returned'}`,
      );
    }

    return { messageId: data.id };
  }
}
