/**
 * EventHandler — contrato do subscriber de domain event.
 *
 * O subscriber inscreve os callbacks no barramento dentro de
 * `setupSubscriptions()`, chamado no construtor. Subscriber que não é
 * instanciado (fora do `EventsModule`) não funciona — e falha em silêncio.
 */
export interface EventHandler {
  setupSubscriptions(): void;
}
