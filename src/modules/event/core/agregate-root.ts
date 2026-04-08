export abstract class AggregateRoot<TEvent = unknown> {
  private readonly _domainEvents: TEvent[] = [];

  protected addDomainEvent(event: TEvent): void {
    this._domainEvents.push(event);
  }

  public pullEvents(): TEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents.length = 0;
    return events;
  }
}
