import { IEvent } from './event-base';

/** Interfaz del Event Bus */
export interface IEventBus {
  /** Publicar un evento */
  publish<T extends IEvent>(event: T): Promise<void>;

  /** Publicar múltiples eventos */
  publishAll(events: IEvent[]): Promise<void>;
}
