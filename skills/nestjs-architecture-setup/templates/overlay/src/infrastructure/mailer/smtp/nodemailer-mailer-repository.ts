import { Logger } from '@nestjs/common';
import type { Transporter } from 'nodemailer';

import {
  MailerRepository,
  type SendMailParams,
  type SendMailResult,
} from '@/core/mailer/mailer-repository.js';

export interface MailSender {
  fromEmail: string;
  fromName: string;
}

/**
 * Envio por SMTP via Nodemailer — base comum do `smtp` (qualquer servidor:
 * Mailpit, SES SMTP, Gmail) e do `ethereal`.
 *
 * O transporte é resolvido de forma PREGUIÇOSA e memoizada: construir o
 * adapter não abre conexão nem cria conta; o primeiro envio cria.
 */
export class NodemailerMailerRepository extends MailerRepository {
  protected readonly logger = new Logger(this.constructor.name);
  private transporter?: Promise<Transporter>;

  constructor(
    private readonly sender: MailSender,
    private readonly resolveTransport: () => Promise<Transporter>,
  ) {
    super();
  }

  async send(params: SendMailParams): Promise<SendMailResult> {
    this.transporter ??= this.resolveTransport().catch((error: unknown) => {
      this.transporter = undefined;
      throw error;
    });

    const transporter = await this.transporter;
    const info = (await transporter.sendMail({
      from: { name: this.sender.fromName, address: this.sender.fromEmail },
      to: params.to,
      replyTo: params.replyTo,
      subject: params.subject,
      html: params.html,
      text: params.text,
    })) as { messageId: string };

    return { messageId: info.messageId, ...this.extraResult(info) };
  }

  /** Gancho para o Ethereal devolver o link de pré-visualização. */
  protected extraResult(_info: unknown): Partial<SendMailResult> {
    return {};
  }
}
