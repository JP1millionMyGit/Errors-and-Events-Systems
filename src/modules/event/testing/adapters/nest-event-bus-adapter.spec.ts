import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IEvent } from '../../core';
import { NestEventBus } from '../../adapters/nest-event-bus-adapter';

describe('NestEventBus', () => {
  const makeEvent = (eventName: string): IEvent => ({
    eventId: crypto.randomUUID(),
    eventName,
    occurredAt: new Date(),
    payload: { ok: true },
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('publish emite usando eventName del evento', async () => {
    const emitter = {
      emitAsync: jest.fn().mockResolvedValue([true]),
    } as unknown as EventEmitter2;

    const bus = new NestEventBus(emitter);
    const event = makeEvent('user.created');

    await bus.publish(event);

    expect(emitter.emitAsync).toHaveBeenCalledWith('user.created', event);
  });

  it('publishAll publica todos los eventos en orden', async () => {
    const emitter = {
      emitAsync: jest.fn().mockResolvedValue([true]),
    } as unknown as EventEmitter2;

    const bus = new NestEventBus(emitter);
    const events = [makeEvent('event.a'), makeEvent('event.b')];

    await bus.publishAll(events);

    expect(emitter.emitAsync).toHaveBeenNthCalledWith(1, 'event.a', events[0]);
    expect(emitter.emitAsync).toHaveBeenNthCalledWith(2, 'event.b', events[1]);
  });

  it('publish captura errores de listeners y los loguea', async () => {
    const emitter = {
      emitAsync: jest.fn().mockRejectedValue(new Error('listener failed')),
    } as unknown as EventEmitter2;

    const loggerSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    const bus = new NestEventBus(emitter);

    await expect(bus.publish(makeEvent('event.fail'))).resolves.toBeUndefined();

    expect(loggerSpy).toHaveBeenCalled();
  });

  it('publishAll continúa aunque falle un evento (publish maneja el error)', async () => {
    const emitter = {
      emitAsync: jest
        .fn()
        .mockRejectedValueOnce(new Error('first failed'))
        .mockResolvedValueOnce([true]),
    } as unknown as EventEmitter2;

    const loggerSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    const bus = new NestEventBus(emitter);
    const events = [makeEvent('event.first'), makeEvent('event.second')];

    await expect(bus.publishAll(events)).resolves.toBeUndefined();

    expect(emitter.emitAsync).toHaveBeenNthCalledWith(
      1,
      'event.first',
      events[0],
    );
    expect(emitter.emitAsync).toHaveBeenNthCalledWith(
      2,
      'event.second',
      events[1],
    );
    expect(loggerSpy).toHaveBeenCalledTimes(1);
  });
});
