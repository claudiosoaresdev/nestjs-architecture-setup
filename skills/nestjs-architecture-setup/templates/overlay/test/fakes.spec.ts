import { FakeEncrypter } from './cryptography/fake-encrypter.js';
import { FakeHasher } from './cryptography/fake-hasher.js';
import { FakeMailerRepository } from './mailer/fake-mailer-repository.js';
import { FakeTemplateRenderer } from './mailer/fake-template-renderer.js';
import { InMemoryStorageRepository } from './storage/in-memory-storage-repository.js';
import { InMemoryUnitOfWork } from './transactions/in-memory-unit-of-work.js';

// Os dublês também têm contrato: um fake quebrado deixa todo use case verde.
describe('test doubles', () => {
  it('FakeHasher hashes and compares', async () => {
    const hasher = new FakeHasher();
    const hash = await hasher.hash('x');

    expect(await hasher.compare('x', hash)).toBe(true);
    expect(await hasher.compare('y', hash)).toBe(false);
  });

  it('FakeHasher dummyCompare resolves', async () => {
    await expect(new FakeHasher().dummyCompare()).resolves.toBeUndefined();
  });

  it('FakeEncrypter exposes the payload', async () => {
    expect(await new FakeEncrypter().encrypt({ sub: '1' })).toBe('{"sub":"1"}');
  });

  it('FakeMailerRepository records sent mail', async () => {
    const mailer = new FakeMailerRepository();
    await mailer.send({ to: 'a@example.com', subject: 's', html: 'h' });

    expect(mailer.sent).toHaveLength(1);
  });

  it('FakeTemplateRenderer records the call and echoes the context', async () => {
    const renderer = new FakeTemplateRenderer();
    const mail = await renderer.render('welcome', { name: 'Ana', n: 1 });

    expect(renderer.calls).toEqual([
      { template: 'welcome', context: { name: 'Ana', n: 1 } },
    ]);
    expect(mail).toEqual({
      subject: 'welcome',
      html: '{"name":"Ana","n":1}',
      text: '{"name":"Ana","n":1}',
    });
  });

  it('InMemoryStorageRepository stores, reads and deletes', async () => {
    const storage = new InMemoryStorageRepository();
    await storage.upload({
      key: 'a.txt',
      body: Buffer.from('a'),
      contentType: 'text/plain',
    });

    expect(await storage.exists('a.txt')).toBe(true);
    expect((await storage.download('a.txt'))?.toString()).toBe('a');

    await storage.delete('a.txt');
    expect(await storage.download('a.txt')).toBeNull();
  });

  it('InMemoryUnitOfWork runs the work and returns its result', async () => {
    await expect(
      new InMemoryUnitOfWork().run(() => Promise.resolve(42)),
    ).resolves.toBe(42);
  });
});
