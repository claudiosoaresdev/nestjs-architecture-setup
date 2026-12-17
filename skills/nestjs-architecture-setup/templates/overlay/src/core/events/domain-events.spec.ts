import { AggregateRoot } from '../entities/aggregate-root.js';
import { UniqueEntityID } from '../entities/unique-entity-id.js';
import type { DomainEvent } from './domain-event.js';
import { DomainEvents } from './domain-events.js';

class CustomAggregateCreated implements DomainEvent {
  public occurredAt = new Date();

  constructor(private readonly aggregate: CustomAggregate) {}

  getAggregateId(): UniqueEntityID {
    return this.aggregate.id;
  }
}

class CustomAggregate extends AggregateRoot<null> {
  static create(id?: UniqueEntityID) {
    const aggregate = new CustomAggregate(null, id);

    aggregate.addDomainEvent(new CustomAggregateCreated(aggregate));

    return aggregate;
  }

  emitAgain() {
    this.addDomainEvent(new CustomAggregateCreated(this));
  }
}

describe('DomainEvents', () => {
  beforeEach(() => {
    DomainEvents.shouldRun = true;
    DomainEvents.clearHandlers();
    DomainEvents.clearMarkedAggregates();
  });

  it('dispatches events only after dispatchEventsForAggregate', () => {
    const callback = vi.fn();
    DomainEvents.register(callback, CustomAggregateCreated.name);

    const aggregate = CustomAggregate.create();

    expect(aggregate.domainEvents).toHaveLength(1);
    expect(callback).not.toHaveBeenCalled();

    DomainEvents.dispatchEventsForAggregate(aggregate.id);

    expect(callback).toHaveBeenCalledOnce();
    expect(callback.mock.calls[0][0]).toBeInstanceOf(CustomAggregateCreated);
    expect(aggregate.domainEvents).toHaveLength(0);
  });

  it('does not dispatch twice', () => {
    const callback = vi.fn();
    DomainEvents.register(callback, CustomAggregateCreated.name);

    const aggregate = CustomAggregate.create();
    DomainEvents.dispatchEventsForAggregate(aggregate.id);
    DomainEvents.dispatchEventsForAggregate(aggregate.id);

    expect(callback).toHaveBeenCalledOnce();
  });

  it('dispatches the events of every instance with the same id', () => {
    const callback = vi.fn();
    DomainEvents.register(callback, CustomAggregateCreated.name);
    const id = new UniqueEntityID();

    CustomAggregate.create(id);
    CustomAggregate.create(id);
    DomainEvents.dispatchEventsForAggregate(id);

    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('keeps an event emitted during dispatch pending for the next one', () => {
    const aggregate = CustomAggregate.create();
    const callback = vi.fn(() => {
      if (callback.mock.calls.length === 1) {
        aggregate.emitAgain();
      }
    });
    DomainEvents.register(callback, CustomAggregateCreated.name);

    DomainEvents.dispatchEventsForAggregate(aggregate.id);
    expect(aggregate.domainEvents).toHaveLength(1);

    DomainEvents.dispatchEventsForAggregate(aggregate.id);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('does not call handlers when shouldRun is false', () => {
    const callback = vi.fn();
    DomainEvents.register(callback, CustomAggregateCreated.name);
    DomainEvents.shouldRun = false;

    const aggregate = CustomAggregate.create();
    DomainEvents.dispatchEventsForAggregate(aggregate.id);

    expect(callback).not.toHaveBeenCalled();
  });

  it('ignores events without handlers', () => {
    const aggregate = CustomAggregate.create();

    expect(() =>
      DomainEvents.dispatchEventsForAggregate(aggregate.id),
    ).not.toThrow();
  });
});
