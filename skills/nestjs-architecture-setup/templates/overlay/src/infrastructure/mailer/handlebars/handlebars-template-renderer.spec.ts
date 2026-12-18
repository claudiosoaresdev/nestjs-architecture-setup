import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { HandlebarsTemplateRenderer } from './handlebars-template-renderer.js';

const TEMPLATES_DIR = join(import.meta.dirname, '..', 'templates');

// Uma fixture por template de `../templates`. Template novo sem fixture quebra
// o teste "three files per template": o contexto de cada e-mail fica provado
// pelo render em modo `strict` (variável ausente lança).
const FIXTURES: Record<string, Record<string, string>> = {
  welcome: { name: 'Ana', url: 'https://app.test/login?from=a%2Fb&x=1' },
};

const TEMPLATE_NAMES = Object.keys(FIXTURES);

let renderer: HandlebarsTemplateRenderer;

describe('HandlebarsTemplateRenderer', () => {
  beforeEach(() => {
    renderer = new HandlebarsTemplateRenderer();
  });

  describe.each(TEMPLATE_NAMES)('%s', (template) => {
    it('should render subject, layout-wrapped html and text with every context value', async () => {
      const context = FIXTURES[template];
      const mail = await renderer.render(template, context);

      expect(mail.subject).not.toBe('');
      expect(mail.subject).not.toMatch(/\s{2,}|\n/);
      expect(mail.html).toMatch(/^<!doctype html>/i);
      expect(mail.html).toContain(`<title>${mail.subject}</title>`);
      expect(mail.text).not.toBe('');

      for (const value of Object.values(context)) {
        expect(mail.text).toContain(value);
      }
    });
  });

  it('should keep exactly three files per template, and no orphans', async () => {
    const files = (await readdir(TEMPLATES_DIR)).filter((file) =>
      file.endsWith('.hbs'),
    );
    const expected = TEMPLATE_NAMES.flatMap((name) => [
      `${name}.html.hbs`,
      `${name}.subject.hbs`,
      `${name}.text.hbs`,
    ]);

    expect(files.sort()).toEqual(expected.sort());
    expect(await readdir(join(TEMPLATES_DIR, 'layouts'))).toEqual([
      'base.html.hbs',
    ]);
  });

  it('should render the copy of welcome', async () => {
    const mail = await renderer.render('welcome', FIXTURES.welcome);

    expect(mail.subject).toBe('Boas-vindas, Ana');
    expect(mail.text).toBe(
      `Olá, Ana! Sua conta foi criada. Para acessar: ${FIXTURES.welcome.url}`,
    );
  });

  it('should put the escaped link in the href and the raw link in the text', async () => {
    const mail = await renderer.render('welcome', FIXTURES.welcome);

    // Handlebars escapa `=` e `&` no atributo; o cliente de e-mail decodifica.
    expect(mail.html).toContain(
      'href="https://app.test/login?from&#x3D;a%2Fb&amp;x&#x3D;1"',
    );
    expect(mail.text).toContain(FIXTURES.welcome.url);
  });

  it('should wrap the html in the base layout', async () => {
    const mail = await renderer.render('welcome', FIXTURES.welcome);

    expect(mail.html).toContain('<html lang="pt-BR">');
    expect(mail.html.indexOf('Sua conta foi criada')).toBeGreaterThan(
      mail.html.indexOf('<body'),
    );
  });

  it('should HTML-escape values in the html but not in the text', async () => {
    const mail = await renderer.render('welcome', {
      ...FIXTURES.welcome,
      name: '<script>alert(1)</script>',
    });

    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(mail.text).toContain('<script>alert(1)</script>');
  });

  it('should collapse whitespace in the subject', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mail-templates-'));

    try {
      await mkdir(join(dir, 'layouts'));
      await writeFile(join(dir, 'layouts', 'base.html.hbs'), '{{{body}}}');
      await writeFile(join(dir, 'hello.subject.hbs'), '  Olá,\n  {{name}}\n');
      await writeFile(join(dir, 'hello.html.hbs'), '<p>{{name}}</p>');
      await writeFile(join(dir, 'hello.text.hbs'), '{{name}}');

      const mail = await new HandlebarsTemplateRenderer(dir).render('hello', {
        name: 'Ana\r\nBcc: x@example.com',
      });

      // Quebra de linha no header abriria injeção de cabeçalho (Bcc:)
      expect(mail.subject).toBe('Olá, Ana Bcc: x@example.com');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('should compile each file once (cache) and retry a file that failed to load', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mail-templates-'));

    try {
      await mkdir(join(dir, 'layouts'));
      await writeFile(join(dir, 'layouts', 'base.html.hbs'), '{{{body}}}');
      await writeFile(join(dir, 'hi.subject.hbs'), 'v1');
      await writeFile(join(dir, 'hi.html.hbs'), '<p>v1</p>');

      const cached = new HandlebarsTemplateRenderer(dir);

      // Sem o .text.hbs: falha, e a falha não fica presa no cache
      await expect(cached.render('hi', {})).rejects.toThrow(
        'Unknown mail template "hi"',
      );
      await writeFile(join(dir, 'hi.text.hbs'), 'v1');
      expect((await cached.render('hi', {})).text).toBe('v1');

      // Já compilado: editar o arquivo não muda o resultado até reiniciar
      await writeFile(join(dir, 'hi.subject.hbs'), 'v2');
      expect((await cached.render('hi', {})).subject).toBe('v1');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('should throw for an unknown template or a name that is not kebab-case', async () => {
    await expect(renderer.render('does-not-exist', {})).rejects.toThrow(
      'Unknown mail template "does-not-exist"',
    );
    await expect(renderer.render('../layouts/base', {})).rejects.toThrow(
      'Unknown mail template',
    );
    await expect(renderer.render('Welcome', {})).rejects.toThrow(
      'Unknown mail template',
    );
  });

  it('should throw when the context lacks a value the template uses', async () => {
    await expect(renderer.render('welcome', { name: 'Ana' })).rejects.toThrow();
  });
});
