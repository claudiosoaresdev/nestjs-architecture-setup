/** E-mail pronto para o `MailerRepository`: assunto, HTML e texto puro. */
export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Port de renderização de e-mail (shared kernel). Quem envia só conhece o nome
 * do template e o contexto; o motor (Handlebars hoje) e onde os arquivos moram
 * ficam na infraestrutura, então trocar o layout não toca o domínio.
 */
export abstract class TemplateRenderer {
  abstract render(
    template: string,
    context: Record<string, unknown>,
  ): Promise<RenderedMail>;
}
