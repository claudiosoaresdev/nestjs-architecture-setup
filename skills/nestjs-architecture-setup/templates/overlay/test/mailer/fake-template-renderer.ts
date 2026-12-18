import {
  type RenderedMail,
  TemplateRenderer,
} from '@/core/mailer/template-renderer.js';

export interface RenderCall {
  template: string;
  context: Record<string, unknown>;
}

/**
 * Determinístico e sem arquivos: o assunto é o nome do template e o corpo é o
 * contexto em JSON, então o teste do subscriber asserta O QUE foi pedido, não
 * a cópia do e-mail (essa é coberta pelo spec do adapter Handlebars).
 */
export class FakeTemplateRenderer extends TemplateRenderer {
  public readonly calls: RenderCall[] = [];

  render(
    template: string,
    context: Record<string, unknown>,
  ): Promise<RenderedMail> {
    this.calls.push({ template, context });
    const body = JSON.stringify(context);

    return Promise.resolve({ subject: template, html: body, text: body });
  }
}
