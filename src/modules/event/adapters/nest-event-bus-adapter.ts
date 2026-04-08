import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IEvent, IEventBus } from '../core';

@Injectable()
export class NestEventBus implements IEventBus {
  private readonly logger = new Logger(NestEventBus.name);

  // Inyectamos el Emitter de NestJS
  constructor(private readonly eventEmitter: EventEmitter2) {}

  async publish<T extends IEvent>(event: T): Promise<void> {
    const eventName = event.eventName; // Usamos la propiedad segura

    try {
      // emitAsync espera a que todos los listeners asíncronos terminen
      await this.eventEmitter.emitAsync(eventName, event);
    } catch (error) {
      this.logger.error(`Error publishing event ${eventName}`, error);
    }
  }

  async publishAll(events: IEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event);
    }
  }

  // En NestJS la suscripción normalmente se hace mediante el decorador @OnEvent
  // Por lo tanto, es opcional implementar este método o hacer un wrapper manual.
  // subscribe<T extends IEvent>(
  //   eventClass: any,
  //   handler: (event: T) => Promise<void> | void,
  // ): any {
  //   const eventName = new eventClass().eventName; // Requiere instanciar, o usar una prop estática

  //   this.eventEmitter.on(eventName, handler);

  //   return {
  //     id: crypto.randomUUID(),
  //     isActive: true,
  //     unsubscribe: () => {
  //       this.eventEmitter.off(eventName, handler as any);
  //     },
  //   };
  // }
}
