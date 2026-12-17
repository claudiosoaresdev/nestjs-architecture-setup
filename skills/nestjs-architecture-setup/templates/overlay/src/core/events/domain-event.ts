import type { UniqueEntityID } from '../entities/unique-entity-id.js';

/**
 * DomainEvent — fato relevante anunciado por um agregado.
 *
 * Interface pura: quem carimba `occurredAt` é o evento concreto, para que
 * nenhum teste fique refém de mock global de relógio.
 */
export interface DomainEvent {
  occurredAt: Date;
  getAggregateId(): UniqueEntityID;
}
