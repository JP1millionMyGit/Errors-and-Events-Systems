# Sistema de eventos (Domain + Integration)

Este módulo define una base simple y tipada para trabajar con eventos de dominio e integración.

- `DomainEvent`: eventos que nacen dentro del dominio (agregados).
- `IntegrationEvent`: eventos pensados para comunicación entre bounded contexts o sistemas externos.
- `AggregateRoot`: buffer de eventos pendientes en el agregado.
- `IEventBus`: contrato de publicación (`publish`, `publishAll`).
- `NestEventBus`: adapter para publicar con `@nestjs/event-emitter`.

## Estructura

- `core/event-base.ts`: contrato base de evento e `IntegrationEvent`.
- `core/domain-event-base.ts`: base de `DomainEvent`.
- `core/agregate-root.ts`: acumulación y extracción de eventos del agregado.
- `core/event-bus.ts`: interfaz del bus.
- `adapters/nest-event-bus-adapter.ts`: implementación para NestJS.
- `diagrams/domain-event-flow.mmd`: flujo completo desde agregado hasta handlers.
- `diagrams/nest-event-bus-flow.mmd`: detalle de publicación con `NestEventBus`.

## Flujo recomendado

1. El agregado ejecuta una acción de dominio.
2. El agregado registra uno o más eventos con `addDomainEvent(...)`.
3. La capa de aplicación llama `pullEvents()` al finalizar el caso de uso.
4. Se publican con `eventBus.publishAll(events)`.
5. Los handlers reaccionan (proyecciones, notificaciones, integración, etc.).

## Ejemplo rápido

```ts
import { AggregateRoot, DomainEvent, IEventBus } from './core';

type UserRegisteredPayload = { email: string };

class UserRegisteredEvent extends DomainEvent<UserRegisteredPayload> {
  constructor(userId: string, payload: UserRegisteredPayload, version: number) {
    super({
      aggregateId: userId,
      eventName: 'user.registered',
      payload,
      aggregateVersion: version,
    });
  }
}

class UserAggregate extends AggregateRoot<UserRegisteredEvent> {
  constructor(
    public readonly id: string,
    private version = 0,
  ) {
    super();
  }

  register(email: string): void {
    this.version += 1;
    this.addDomainEvent(
      new UserRegisteredEvent(this.id, { email }, this.version),
    );
  }
}

async function run(eventBus: IEventBus): Promise<void> {
  const aggregate = new UserAggregate('user-1');
  aggregate.register('mail@acme.com');

  const events = aggregate.pullEvents();
  await eventBus.publishAll(events);
}
```

## Cuándo usar cada tipo

- Usa `DomainEvent` cuando el evento representa algo que pasó dentro del modelo de dominio.
- Usa `IntegrationEvent` cuando el mensaje está orientado a integración (mensajería, otros servicios).

## Notas prácticas

- `metadata` es opcional para evitar ruido en eventos locales.
- El adapter `NestEventBus` captura errores de listeners y los registra en logs para evitar romper el flujo principal.
- `publishAll` respeta el orden de la lista de eventos.
