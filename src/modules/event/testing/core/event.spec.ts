import { AggregateRoot, DomainEvent, IntegrationEvent } from '../../core';

describe('Event Core', () => {
  class UserRegisteredIntegrationEvent extends IntegrationEvent<{
    email: string;
  }> {
    constructor(email: string) {
      super({
        eventName: 'user.registered.integration',
        payload: { email },
      });
    }
  }

  class UserCreatedDomainEvent extends DomainEvent<{ email: string }> {
    constructor(aggregateId: string, email: string, aggregateVersion: number) {
      super({
        aggregateId,
        eventName: 'user.created.domain',
        payload: { email },
        aggregateVersion,
      });
    }
  }

  class UserAggregate extends AggregateRoot<UserCreatedDomainEvent> {
    constructor(
      public readonly id: string,
      private version = 0,
    ) {
      super();
    }

    create(email: string): void {
      this.version += 1;
      this.addDomainEvent(
        new UserCreatedDomainEvent(this.id, email, this.version),
      );
    }
  }

  it('IntegrationEvent crea metadatos básicos y permite metadata opcional', () => {
    const event = new UserRegisteredIntegrationEvent('user@mail.com');

    expect(event.eventName).toBe('user.registered.integration');
    expect(event.payload).toEqual({ email: 'user@mail.com' });
    expect(event.eventId).toBeDefined();
    expect(event.occurredAt).toBeInstanceOf(Date);
    expect(event.metadata).toBeUndefined();
  });

  it('IntegrationEvent conserva metadata cuando se provee', () => {
    class UserSyncedIntegrationEvent extends IntegrationEvent<{ id: string }> {
      constructor(id: string) {
        super({
          eventName: 'user.synced.integration',
          payload: { id },
          metadata: {
            correlationId: 'corr-1',
            userId: 'admin-1',
          },
        });
      }
    }

    const event = new UserSyncedIntegrationEvent('u-1');

    expect(event.metadata).toEqual({
      correlationId: 'corr-1',
      userId: 'admin-1',
    });
  });

  it('DomainEvent conserva aggregateId y aggregateVersion', () => {
    const event = new UserCreatedDomainEvent('agg-1', 'domain@mail.com', 3);

    expect(event.eventName).toBe('user.created.domain');
    expect(event.aggregateId).toBe('agg-1');
    expect(event.aggregateVersion).toBe(3);
    expect(event.payload).toEqual({ email: 'domain@mail.com' });
    expect(event.eventId).toBeDefined();
    expect(event.occurredAt).toBeInstanceOf(Date);
  });

  it('AggregateRoot acumula y limpia eventos con pullEvents()', () => {
    const aggregate = new UserAggregate('agg-2');
    aggregate.create('a@mail.com');
    aggregate.create('b@mail.com');

    const firstPull = aggregate.pullEvents();
    const secondPull = aggregate.pullEvents();

    expect(firstPull).toHaveLength(2);
    expect(firstPull[0].eventName).toBe('user.created.domain');
    expect(firstPull[1].payload).toEqual({ email: 'b@mail.com' });
    expect(secondPull).toEqual([]);
  });

  it('pullEvents retorna copia defensiva (mutar retorno no reinyecta eventos)', () => {
    const aggregate = new UserAggregate('agg-3');
    aggregate.create('x@mail.com');

    const pulled = aggregate.pullEvents();
    pulled.push(new UserCreatedDomainEvent('fake', 'fake@mail.com', 99));

    expect(aggregate.pullEvents()).toEqual([]);
  });
});
