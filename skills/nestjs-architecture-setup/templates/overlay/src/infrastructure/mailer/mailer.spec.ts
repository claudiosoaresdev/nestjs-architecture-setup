import { makeEnvService } from '@test/env/make-env.js';
import type { Resend } from 'resend';

import { createMailerRepository } from './create-mailer-repository.js';
import { EtherealMailerRepository } from './ethereal/ethereal-mailer-repository.js';
import { ResendMailerRepository } from './resend/resend-mailer-repository.js';
import { SmtpMailerRepository } from './smtp/smtp-mailer-repository.js';

const nodemailer = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({ messageId: '<id@test>' });

  return {
    sendMail,
    createTransport: vi.fn(() => ({ sendMail })),
    createTestAccount: vi
      .fn()
      .mockResolvedValue({ user: 'tmp-user', pass: 'tmp-pass' }),
    getTestMessageUrl: vi.fn(() => 'https://ethereal.email/message/abc'),
  };
});

vi.mock('nodemailer', () => nodemailer);

const sender = {
  MAILER_FROM_EMAIL: 'no-reply@example.com',
  MAILER_FROM_NAME: 'App',
};
const mail = { to: 'ana@example.com', subject: 'Hi', html: '<p>Hi</p>' };

describe('mailer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createMailerRepository', () => {
    it('defaults to Ethereal', () => {
      expect(
        createMailerRepository(
          makeEnvService({ ...sender, MAILER_PROVIDER: 'ethereal' }),
        ),
      ).toBeInstanceOf(EtherealMailerRepository);
    });

    it('selects SMTP', () => {
      expect(
        createMailerRepository(
          makeEnvService({
            ...sender,
            MAILER_PROVIDER: 'smtp',
            MAILER_SMTP_HOST: 'localhost',
            MAILER_SMTP_PORT: 1025,
            MAILER_SMTP_SECURE: false,
          }),
        ),
      ).toBeInstanceOf(SmtpMailerRepository);
    });

    it('selects Resend', () => {
      expect(
        createMailerRepository(
          makeEnvService({
            ...sender,
            MAILER_PROVIDER: 'resend',
            MAILER_RESEND_API_KEY: 're_test',
          }),
        ),
      ).toBeInstanceOf(ResendMailerRepository);
    });

    it('does not open transports or create accounts on construction', () => {
      createMailerRepository(
        makeEnvService({ ...sender, MAILER_PROVIDER: 'ethereal' }),
      );

      expect(nodemailer.createTransport).not.toHaveBeenCalled();
      expect(nodemailer.createTestAccount).not.toHaveBeenCalled();
    });
  });

  describe('EtherealMailerRepository', () => {
    it('creates a throwaway account once and returns the preview URL', async () => {
      const mailer = new EtherealMailerRepository({
        fromEmail: 'no-reply@example.com',
        fromName: 'App',
      });

      const first = await mailer.send(mail);
      await mailer.send(mail);

      expect(nodemailer.createTestAccount).toHaveBeenCalledOnce();
      expect(nodemailer.createTransport).toHaveBeenCalledOnce();
      expect(nodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.ethereal.email',
          auth: { user: 'tmp-user', pass: 'tmp-pass' },
        }),
      );
      expect(first).toEqual({
        messageId: '<id@test>',
        previewUrl: 'https://ethereal.email/message/abc',
      });
    });

    it('uses the configured account when given', async () => {
      const mailer = new EtherealMailerRepository({
        fromEmail: 'no-reply@example.com',
        fromName: 'App',
        user: 'u',
        pass: 'p',
      });

      await mailer.send(mail);

      expect(nodemailer.createTestAccount).not.toHaveBeenCalled();
    });

    it('retries account creation after a failure', async () => {
      nodemailer.createTestAccount.mockRejectedValueOnce(new Error('offline'));
      const mailer = new EtherealMailerRepository({
        fromEmail: 'no-reply@example.com',
        fromName: 'App',
      });

      await expect(mailer.send(mail)).rejects.toThrow('offline');
      await expect(mailer.send(mail)).resolves.toBeDefined();
    });
  });

  describe('SmtpMailerRepository', () => {
    it('sends through the configured SMTP server', async () => {
      const mailer = new SmtpMailerRepository({
        fromEmail: 'no-reply@example.com',
        fromName: 'App',
        host: 'localhost',
        port: 1025,
        secure: false,
      });

      const result = await mailer.send({ ...mail, text: 'Hi' });

      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        host: 'localhost',
        port: 1025,
        secure: false,
        auth: undefined,
      });
      expect(nodemailer.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: { name: 'App', address: 'no-reply@example.com' },
          to: 'ana@example.com',
          text: 'Hi',
        }),
      );
      expect(result).toEqual({ messageId: '<id@test>' });
    });
  });

  describe('ResendMailerRepository', () => {
    function makeClient(response: unknown) {
      return { emails: { send: vi.fn().mockResolvedValue(response) } };
    }

    it('sends through the Resend API', async () => {
      const client = makeClient({ data: { id: 'res_1' }, error: null });
      const mailer = new ResendMailerRepository(
        { fromEmail: 'no-reply@example.com', fromName: 'App', apiKey: 'k' },
        client as unknown as Pick<Resend, 'emails'>,
      );

      await expect(mailer.send(mail)).resolves.toEqual({ messageId: 'res_1' });
      expect(client.emails.send).toHaveBeenCalledWith(
        expect.objectContaining({ from: 'App <no-reply@example.com>' }),
      );
    });

    it('throws when Resend reports an error', async () => {
      const client = makeClient({ data: null, error: { message: 'invalid' } });
      const mailer = new ResendMailerRepository(
        { fromEmail: 'no-reply@example.com', fromName: 'App', apiKey: 'k' },
        client as unknown as Pick<Resend, 'emails'>,
      );

      await expect(mailer.send(mail)).rejects.toThrow('invalid');
    });
  });
});
