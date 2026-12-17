import type { AggregateRoot } from '../entities/aggregate-root.js';
import type { UniqueEntityID } from '../entities/unique-entity-id.js';
import type { DomainEvent } from './domain-event.js';

// O único `any` do bloco: o mapa guarda callbacks de eventos concretos
// diferentes. A superfície pública continua tipada pelo genérico de `register`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DomainEventCallback = (event: any) => void | Promise<void>;

/**
 * DomainEvents — barramento em memória de domain events.
 *
 * Ciclo: o agregado emite e se marca como pendente; o adapter de repositório
 * chama `dispatchEventsForAggregate(id)` DEPOIS de persistir; o barramento acha
 * os handlers pelo nome da classe do evento e os executa (fire-and-forget).
 *
 * Entrega confiável (processo caindo entre o commit e o handler) é papel de uma
 * transactional outbox, que troca o transporte sem mudar este contrato.
 */
export class DomainEvents {
  private static handlersMap: Record<string, DomainEventCallback[]> = {};
  private static markedAggregates: AggregateRoot<unknown>[] = [];

  /** Ligado por padrão; testes unitários de use case podem desligar. */
  public static shouldRun = true;

  public static register<T extends DomainEvent>(
    callback: (event: T) => void | Promise<void>,
    eventName: string,
  ): void {
    this.handlersMap[eventName] ??= [];
    this.handlersMap[eventName].push(callback as DomainEventCallback);
  }

  /** Dedup por identidade de objeto: duas instâncias = dois agregados. */
  public static markAggregateForDispatch(
    aggregate: AggregateRoot<unknown>,
  ): void {
    if (!this.markedAggregates.includes(aggregate)) {
      this.markedAggregates.push(aggregate);
    }
  }

  /**
   * Copia os pendentes, esvazia, desmarca e só então despacha: um handler que
   * emite no mesmo agregado durante o despacho deixa o evento novo pendente em
   * vez de apagá-lo junto.
   */
  public static dispatchEventsForAggregate(id: UniqueEntityID): void {
    const aggregates = this.markedAggregates.filter((aggregate) =>
      aggregate.id.equals(id),
    );

    for (const aggregate of aggregates) {
      const pendingEvents = [...aggregate.domainEvents];

      aggregate.clearEvents();
      this.unmark(aggregate);

      for (const event of pendingEvents) {
        this.dispatch(event);
      }
    }
  }

  public static clearHandlers(): void {
    this.handlersMap = {};
  }

  public static clearMarkedAggregates(): void {
    this.markedAggregates = [];
  }

  private static dispatch(event: DomainEvent): void {
    if (!this.shouldRun) {
      return;
    }

    const handlers = this.handlersMap[event.constructor.name] ?? [];

    for (const handler of handlers) {
      void handler(event);
    }
  }

  private static unmark(aggregate: AggregateRoot<unknown>): void {
    const index = this.markedAggregates.indexOf(aggregate);

    if (index !== -1) {
      this.markedAggregates.splice(index, 1);
    }
  }
}
