import { makeEnvService } from '@test/env/make-env.js';

import { AggregateRoot } from '@/core/entities/aggregate-root.js';
import type { UniqueEntityID } from '@/core/entities/unique-entity-id.js';
import type { DomainEvent } from '@/core/events/domain-event.js';
import { DomainEvents } from '@/core/events/domain-events.js';

import { PrismaService } from './prisma.service.js';
import { PrismaUnitOfWork } from './prisma-unit-of-work.js';

class ProbeCreated implements DomainEvent {
  public occurredAt = new Date();

  constructor(private readonly probe: Probe) {}

  getAggregateId(): UniqueEntityID {
    return this.probe.id;
  }
}

/** Agregado só deste teste: nasce com um evento pendente. */
class Probe extends AggregateRoot<{ email: string }> {
  static create(email: string): Probe {
    const probe = new Probe({ email });

    probe.addDomainEvent(new ProbeCreated(probe));

    return probe;
  }

  get email(): string {
    return this.props.email;
  }
}

describe('PrismaUnitOfWork (e2e)', () => {
  const prisma = new PrismaService(
    makeEnvService({
      DATABASE_URL: process.env.DATABASE_URL,
      NODE_ENV: 'test',
    }),
  );
  const unitOfWork = new PrismaUnitOfWork(prisma);
  let handler: ReturnType<typeof vi.fn<(event: unknown) => void>>;

  /** O que um repositório Prisma faz: grava por `prisma.client` e adia o evento. */
  async function save(probe: Probe): Promise<void> {
    await prisma.client.user.create({
      data: {
        id: probe.id.toString(),
        name: 'Probe',
        email: probe.email,
        passwordHash: 'x',
      },
    });
    prisma.dispatchEventsAfterCommit(probe.id);
  }

  async function exists(probe: Probe): Promise<boolean> {
    const row = await prisma.client.user.findUnique({
      where: { id: probe.id.toString() },
    });

    return row !== null;
  }

  beforeAll(async () => {
    await prisma.onModuleInit();
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  beforeEach(() => {
    DomainEvents.clearHandlers();
    DomainEvents.clearMarkedAggregates();
    DomainEvents.shouldRun = true;
    handler = vi.fn<(event: unknown) => void>();
    DomainEvents.register(handler, ProbeCreated.name);
  });

  it('commits the writes and dispatches their events only after the commit', async () => {
    const probe = Probe.create('uow-commit@example.com');

    await unitOfWork.run(async () => {
      await save(probe);

      expect(prisma.isInTransaction()).toBe(true);
      expect(handler).not.toHaveBeenCalled();
    });

    expect(handler).toHaveBeenCalledOnce();
    expect(await exists(probe)).toBe(true);
  });

  it('rolls back every write and never dispatches the events of a failed unit', async () => {
    const first = Probe.create('uow-rollback-1@example.com');
    const second = Probe.create('uow-rollback-2@example.com');

    await expect(
      unitOfWork.run(async () => {
        await save(first);
        await save(second);
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');

    expect(handler).not.toHaveBeenCalled();
    expect(first.domainEvents).toHaveLength(0);
    expect(await exists(first)).toBe(false);
    expect(await exists(second)).toBe(false);

    // Nem um despacho posterior do mesmo agregado ressuscita o evento
    DomainEvents.dispatchEventsForAggregate(first.id);
    expect(handler).not.toHaveBeenCalled();
  });

  it('reuses the outer transaction when nested (one all-or-nothing unit)', async () => {
    const probe = Probe.create('uow-nested@example.com');

    await expect(
      unitOfWork.run(async () => {
        await unitOfWork.run(() => save(probe));
        throw new Error('outer fails');
      }),
    ).rejects.toThrow('outer fails');

    expect(await exists(probe)).toBe(false);
    expect(handler).not.toHaveBeenCalled();
  });

  it('runs raw queries inside the same transaction', async () => {
    const txid = () =>
      prisma.client.$queryRaw<
        { id: bigint }[]
      >`SELECT txid_current() AS id`.then(([row]) => row.id);

    const [first, second] = await unitOfWork.run(async () => [
      await txid(),
      await txid(),
    ]);

    // Duas consultas, um id de transação: estavam na mesma unidade. Fora dela
    // cada consulta é a própria transação (autocommit).
    expect(first).toBe(second);
    expect(await txid()).not.toBe(await txid());
    expect(prisma.isInTransaction()).toBe(false);
  });

  it('runs the handlers outside the transaction (their writes use the normal client)', async () => {
    let handlerSawTransaction: boolean | undefined;

    DomainEvents.clearHandlers();
    DomainEvents.register(() => {
      handlerSawTransaction = prisma.isInTransaction();
    }, ProbeCreated.name);

    await unitOfWork.run(() => save(Probe.create('uow-handler@example.com')));

    expect(handlerSawTransaction).toBe(false);
  });

  it('dispatches immediately outside a unit', async () => {
    await save(Probe.create('uow-none@example.com'));

    expect(handler).toHaveBeenCalledOnce();
  });
});
