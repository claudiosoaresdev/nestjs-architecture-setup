import type { DomainEvent } from '../events/domain-event.js';
import { DomainEvents } from '../events/domain-events.js';
import { Entity } from './entity.js';

/**
 * AggregateRoot — porta de entrada do agregado e único ponto que anuncia fatos
 * de domínio.
 *
 * O agregado só ACUMULA eventos. Quem despacha é o adapter de repositório,
 * DEPOIS de persistir (no Prisma, `prisma.dispatchEventsAfterCommit(id)`, que
 * dentro de um `UnitOfWork` espera o commit e descarta no rollback): despachar
 * antes do commit faria alguém reagir a um estado que não foi gravado.
 *
 * `clearEvents()` esvazia in-place: reatribuir o array deixaria uma referência
 * já capturada cheia de eventos fantasma.
 */
export abstract class AggregateRoot<Props> extends Entity<Props> {
  private readonly _domainEvents: DomainEvent[] = [];

  get domainEvents(): readonly DomainEvent[] {
    return this._domainEvents;
  }

  protected addDomainEvent(domainEvent: DomainEvent): void {
    this._domainEvents.push(domainEvent);
    DomainEvents.markAggregateForDispatch(this);
  }

  public clearEvents(): void {
    this._domainEvents.length = 0;
  }
}
