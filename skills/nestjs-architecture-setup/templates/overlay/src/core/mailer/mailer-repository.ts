export interface SendMailParams {
  to: string | string[];
  subject: string;
  html: string;
  /** Versão texto; quando omitida o adapter envia só HTML. */
  text?: string;
  replyTo?: string;
}

export interface SendMailResult {
  messageId: string;
  /** Link de pré-visualização (só o Ethereal devolve). */
  previewUrl?: string;
}

/**
 * Port de envio de e-mail (shared kernel). O domínio não conhece provedor nem
 * transporte — a escolha é do `MailerModule` (`MAILER_PROVIDER`).
 */
export abstract class MailerRepository {
  abstract send(params: SendMailParams): Promise<SendMailResult>;
}
