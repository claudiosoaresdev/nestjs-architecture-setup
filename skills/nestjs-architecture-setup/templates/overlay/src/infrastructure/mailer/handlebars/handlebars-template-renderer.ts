import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import Handlebars from 'handlebars';

import {
  type RenderedMail,
  TemplateRenderer,
} from '@/core/mailer/template-renderer.js';

// Relativo a este arquivo: vale em `src/` (vitest/tsx) e em `dist/`, para onde
// o `nest build` copia os `.hbs` (assets do nest-cli.json).
const DEFAULT_TEMPLATES_DIR = join(import.meta.dirname, '..', 'templates');

// Só kebab-case: o nome vira caminho de arquivo, então `../` nunca passa.
const TEMPLATE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Part = 'subject' | 'html' | 'text';

/**
 * Adapter Handlebars do `TemplateRenderer`. Cada template é o trio
 * `<nome>.subject.hbs`, `<nome>.html.hbs` e `<nome>.text.hbs`; o HTML é
 * embrulhado por `layouts/base.html.hbs` no slot `{{{body}}}`.
 */
export class HandlebarsTemplateRenderer extends TemplateRenderer {
  // Instância isolada: helpers/partials de outra lib não vazam para cá.
  private readonly handlebars = Handlebars.create();
  private readonly cache = new Map<
    string,
    Promise<Handlebars.TemplateDelegate>
  >();

  constructor(private readonly templatesDir = DEFAULT_TEMPLATES_DIR) {
    super();
  }

  async render(
    template: string,
    context: Record<string, unknown>,
  ): Promise<RenderedMail> {
    if (!TEMPLATE_NAME.test(template)) {
      throw new Error(`Unknown mail template "${template}"`);
    }

    const [subject, body, text, layout] = await Promise.all([
      this.compiled(`${template}.subject.hbs`, template, 'subject'),
      this.compiled(`${template}.html.hbs`, template, 'html'),
      this.compiled(`${template}.text.hbs`, template, 'text'),
      this.compiled(join('layouts', 'base.html.hbs'), 'layouts/base', 'html'),
    ]);

    // Assunto é uma linha só: quebra do arquivo ou de um valor não pode ir no
    // header (e um `\n` ali abriria espaço para injeção de cabeçalho).
    const renderedSubject = subject(context).replace(/\s+/g, ' ').trim();

    return {
      subject: renderedSubject,
      html: layout({ subject: renderedSubject, body: body(context) }),
      text: text(context).trimEnd(),
    };
  }

  /** Compila uma vez por arquivo; falha de leitura não fica presa no cache. */
  private compiled(
    file: string,
    template: string,
    part: Part,
  ): Promise<Handlebars.TemplateDelegate> {
    const cached = this.cache.get(file);

    if (cached) {
      return cached;
    }

    const compiling = this.compile(file, template, part);
    this.cache.set(file, compiling);
    compiling.catch(() => this.cache.delete(file));

    return compiling;
  }

  private async compile(
    file: string,
    template: string,
    part: Part,
  ): Promise<Handlebars.TemplateDelegate> {
    let source: string;

    try {
      source = await readFile(join(this.templatesDir, file), 'utf8');
    } catch {
      throw new Error(`Unknown mail template "${template}"`);
    }

    return this.handlebars.compile(source, {
      // Variável ausente lança em vez de sair vazia: e-mail sem o código é bug.
      strict: true,
      // Escapar é coisa de HTML; no assunto e no texto puro viraria `&amp;`.
      noEscape: part !== 'html',
    });
  }
}
