import { IEventMetadata } from './event-base';
import { IEvent } from './event-base';

/**
 * Interfaz para Domain Events específicamente
 */
interface IDomainEvent<T = unknown> extends Omit<IEvent, 'eventName'> {
  // ID del agregado que originó el evento
  readonly aggregateId: string;

  /** Versión del agregado (para optimistic locking) */
  readonly aggregateVersion?: number;

  readonly payload: T;

  readonly eventName: string;
}

export abstract class DomainEvent<T> implements IDomainEvent<T> {
  readonly eventId: string;
  readonly occurredAt: Date;
  readonly metadata?: IEventMetadata;
  readonly aggregateId: string;
  readonly payload: T;
  readonly aggregateVersion?: number;
  readonly eventName: string;

  constructor(props: {
    aggregateId: string;
    payload: T;
    eventName: string;
    aggregateVersion?: number;
    metadata?: IEventMetadata;
  }) {
    this.eventId = crypto.randomUUID();
    this.occurredAt = new Date();
    this.aggregateId = props.aggregateId;
    this.payload = props.payload;
    this.aggregateVersion = props.aggregateVersion;
    this.eventName = props.eventName;
    if (props.metadata) {
      this.metadata = props.metadata;
    }
  }
}
