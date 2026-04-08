// Core Result type interfaces
type ResultTaggedUnion = {
  _tag: string;
};

type TaggedHandlers<U extends ResultTaggedUnion, R> = {
  [K in U['_tag']]: (value: Extract<U, { _tag: K }>) => R;
};

const matchTagged = <U extends ResultTaggedUnion, R>(
  value: U,
  handlers: TaggedHandlers<U, R>,
): R => {
  const handler = handlers[value._tag] as (value: U) => R;
  return handler(value);
};

// Core Result type interfaces
/** Representa un resultado exitoso. */
interface Ok<T> {
  readonly _tag: 'Ok';
  readonly value: T;
}

/** Representa un resultado fallido. */
interface Err<E> {
  readonly _tag: 'Err';
  readonly err: E;
}

/** Union discriminado del Result. */
type IResult<T, E> = Ok<T> | Err<E>;

/** Contrato público del Result. */
type ResultContract<T, E extends ResultTaggedUnion> = {
  isOk(): boolean;
  isErr(): boolean;
  match<U>(handlers: { Ok: (value: T) => U; Err: TaggedHandlers<E, U> }): U;
  map<U>(fn: (value: T) => U): ResultContract<U, E>;
  mapError<U extends ResultTaggedUnion>(
    fn: (err: E) => U,
  ): ResultContract<T, U>;
  andThen<U>(fn: (value: T) => ResultContract<U, E>): ResultContract<U, E>;
  getOrThrow(): T;
  getOrThrow(mapErr: (err: E) => Error): T;
  getOrElse(defaultValue: T | (() => T)): T;
};

/**
 * Result tipado para manejar errores sin excepciones en el flujo normal.
 * Obliga al consumidor a decidir explícitamente cómo manejar el error.
 */
class ResultImpl<T, E extends ResultTaggedUnion> implements ResultContract<
  T,
  E
> {
  /**
   * @param input Resultado interno (`Ok` o `Err`).
   */
  constructor(private readonly input: IResult<T, E>) {}

  /** Crea un `Result` exitoso. */
  /** Retorna `true` cuando el resultado es `Ok`. */
  isOk() {
    return this.input._tag === 'Ok';
  }
  /** Retorna `true` cuando el resultado es `Err`. */
  isErr() {
    return this.input._tag === 'Err';
  }

  /**
   * Manejo exhaustivo forzado: obliga a declarar Ok y todos los tags del Err.
   */
  match<U>(handlers: { Ok: (value: T) => U; Err: TaggedHandlers<E, U> }): U {
    return this.input._tag === 'Ok'
      ? handlers.Ok(this.input.value)
      : matchTagged(this.input.err, handlers.Err);
  }

  /** Transforma el valor cuando es `Ok`, manteniendo el `Err` intacto. */
  map<U>(fn: (value: T) => U): ResultContract<U, E> {
    return this.input._tag === 'Ok'
      ? new ResultImpl<U, E>({ _tag: 'Ok', value: fn(this.input.value) })
      : new ResultImpl<U, E>({ _tag: 'Err', err: this.input.err });
  }

  /** Transforma el error cuando es `Err`, manteniendo el `Ok` intacto. */
  mapError<U extends ResultTaggedUnion>(
    fn: (err: E) => U,
  ): ResultContract<T, U> {
    return this.input._tag === 'Err'
      ? new ResultImpl<T, U>({ _tag: 'Err', err: fn(this.input.err) })
      : new ResultImpl<T, U>({ _tag: 'Ok', value: this.input.value });
  }

  /** Encadena otro `Result` cuando es `Ok`, propagando el `Err`. */
  andThen<U>(fn: (value: T) => ResultContract<U, E>): ResultContract<U, E> {
    return this.input._tag === 'Ok'
      ? fn(this.input.value)
      : new ResultImpl<U, E>({ _tag: 'Err', err: this.input.err });
  }

  /**
   * Retorna el valor si es `Ok`, o lanza una excepción.
   * @param mapErr Mapeo opcional del error de dominio a `Error`.
   */
  getOrThrow(): T;
  getOrThrow(mapErr: (err: E) => Error): T;
  getOrThrow(mapErr?: (err: E) => Error): T {
    if (this.input._tag === 'Ok') {
      return this.input.value;
    }
    const err = this.input.err;
    if (mapErr) {
      throw mapErr(err);
    }
    if (err instanceof Error) {
      throw err;
    }
    const message =
      typeof (err as { message?: unknown }).message === 'string'
        ? (err as unknown as { message: string }).message
        : JSON.stringify(err);
    throw new Error(message);
  }

  /** Retorna el valor si es `Ok`, o un default (lazy o eager). */
  getOrElse(defaultValue: T | (() => T)): T {
    if (this.input._tag === 'Ok') {
      return this.input.value;
    }
    return typeof defaultValue === 'function'
      ? (defaultValue as () => T)()
      : defaultValue;
  }
}

const createResult = {
  ok<T, E extends ResultTaggedUnion>(value: T): ResultContract<T, E> {
    return new ResultImpl<T, E>({ _tag: 'Ok', value });
  },
  err<T, E extends ResultTaggedUnion>(err: E): ResultContract<T, E> {
    return new ResultImpl<T, E>({ _tag: 'Err', err });
  },
};

type Result<T, E extends ResultTaggedUnion> = ResultContract<T, E>;
export { createResult, type ResultTaggedUnion, type Result };
