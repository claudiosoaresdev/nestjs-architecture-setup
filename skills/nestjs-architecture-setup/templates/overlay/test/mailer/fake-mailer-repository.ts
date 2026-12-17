import {
  MailerRepository,
  type SendMailParams,
  type SendMailResult,
} from '@/core/mailer/mailer-repository.js';

/** Guarda os e-mails "enviados" para o teste assertar. */
export class FakeMailerRepository extends MailerRepository {
  public readonly sent: SendMailParams[] = [];

  send(params: SendMailParams): Promise<SendMailResult> {
    this.sent.push(params);

    return Promise.resolve({ messageId: `fake-${this.sent.length}` });
  }
}
