/**
 * Interfaz base para TODOS los eventos
 * Define el contrato mínimo que debe cumplir un evento
 */
export interface IEvent {
  /** Identificador único del evento */
  readonly eventId: string;

  /** Nombre del tipo de evento */
  readonly eventName: string;

  /** Cuándo ocurrió el evento */
  readonly occurredAt: Date;

  // Data el evento
  readonly payload: unknown;

  /** Versión del esquema del evento (para evolución) */
  readonly metadata?: IEventMetadata;
}

export interface IEventMetadata {
  /** ID para correlacionar eventos del mismo flujo */
  correlationId?: string;

  /** ID del usuario que originó la acción */
  userId?: string;
}

export abstract class IntegrationEvent<T = unknown> implements IEvent {
  public eventId: string;
  public eventName: string;
  public occurredAt: Date;
  public payload: T;
  public metadata?: IEventMetadata;

  constructor(props: {
    eventName: string;
    payload: T;
    metadata?: IEventMetadata;
  }) {
    this.eventId = crypto.randomUUID();
    this.occurredAt = new Date();
    this.eventName = props.eventName;
    this.payload = props.payload;
    if (props.metadata) {
      this.metadata = props.metadata;
    }
  }
}
