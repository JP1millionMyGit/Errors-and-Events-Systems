# Sistema de errores con Result

Este módulo define un `Result<T, E>` sencillo para manejo de errores tipado y explícito, evitando excepciones como flujo principal. La idea es **devolver** un resultado exitoso o un error y forzar al consumidor a decidir qué hacer.

## Mentalidad y lógica

- **No lances errores para flujo normal**: devuelve `Result.err(...)`.
- **No ignores errores**: siempre consume el `Result` con `match`, `andThen`, `map`, `getOrElse` o `getOrThrow`.
- **Transforma errores con intención**: usa `mapError` para traducir errores dentro de una capa sin lanzar excepciones.
- **Encadena con intención**: usa `andThen` para pasos que también pueden fallar y `map` para transformar valores exitosos.
- **Convierte errores al borde**: solo en el límite (controllers, handlers, integración) convierte a excepción o respuesta HTTP.
- **Errores discriminados**: el tipo `E` debe tener `_tag` para permitir manejo exhaustivo.

## API principal

- `Result.ok(value)` crea un resultado exitoso.
- `Result.err(err)` crea un resultado fallido.
- `isOk()` / `isErr()` indican el estado.
- `match({ Ok, Err })` obliga a definir explícitamente las dos ramas y exige
  un mapa exhaustivo de errores con `_tag`.
- `map(fn)` transforma el valor solo si es `Ok`.
- `mapError(fn)` transforma el error solo si es `Err`.
- `andThen(fn)` encadena otro `Result` si es `Ok`.
- `getOrThrow(mapErr?)` obtiene el valor o lanza `Error` (opcionalmente mapeado).
- `getOrElse(defaultValue)` devuelve el valor o un default.

## Ejemplos

### 1) Flujo simple con `match`

```ts
import { Result } from './core';

type User = { id: string; email: string };
type DomainError = { _tag: 'NotFoundError'; id: string };

function findUser(id: string): Result<User, DomainError> {
  return id === '1'
    ? Result.ok({ id: '1', email: 'user@mail.com' })
    : Result.err({ _tag: 'NotFoundError', id });
}

const result = findUser('2');

const message = result.match({
  Ok: (user) => `Hola ${user.email}`,
  Err: {
    NotFoundError: () => 'Usuario no existe',
  },
});
```

### 2) Encadenar pasos que también pueden fallar (`andThen`)

```ts
import { Result } from './core';

type User = { id: string; email: string };

type DomainError =
  | { _tag: 'NotFoundError'; id: string }
  | { _tag: 'InvalidEmail'; value: string };

function findUser(id: string): Result<User, DomainError> {
  return id === '1'
    ? Result.ok({ id: '1', email: 'user@mail.com' })
    : Result.err({ _tag: 'NotFoundError', id });
}

function validateEmail(user: User): Result<User, DomainError> {
  return user.email.includes('@')
    ? Result.ok(user)
    : Result.err({ _tag: 'InvalidEmail', value: user.email });
}

const result = findUser('1').andThen(validateEmail);
```

### 3) Transformar valores exitosos (`map`)

```ts
import { Result } from './core';

type User = { id: string; email: string };

type DomainError = { _tag: 'NotFoundError'; id: string };

function findUser(id: string): Result<User, DomainError> {
  return id === '1'
    ? Result.ok({ id: '1', email: 'user@mail.com' })
    : Result.err({ _tag: 'NotFoundError', id });
}

const emailResult = findUser('1').map((user) => user.email);
```

### 4) Transformar errores dentro de una capa (`mapError`)

Útil para adaptar un error interno a un error del módulo actual **sin lanzar excepción**.

```ts
import { Result } from './core';

type InfraError = { _tag: 'InfraError'; reason: string };
type DomainError = { _tag: 'UserRepositoryError'; detail: string };

const result = Result.err<number, InfraError>({
  _tag: 'InfraError',
  reason: 'timeout',
});

const mapped = result.mapError<DomainError>((err) => ({
  _tag: 'UserRepositoryError',
  detail: err.reason,
}));
```

### 5) Convertir a excepción solo en el borde (`getOrThrow`)

```ts
import { Result } from './core';

type DomainError =
  | { _tag: 'NotFoundError'; id: string }
  | { _tag: 'InvalidEmail'; value: string };

const result = Result.err<never, DomainError>({
  _tag: 'NotFoundError',
  id: '1',
});

const user = result.getOrThrow(
  (err) => new Error(`Error de dominio: ${err._tag}`),
);
```

### 6) Exhaustividad integrada en `Result.match`

```ts
type DomainError =
  | { _tag: 'NotFoundError'; id: string }
  | { _tag: 'UnauthorizedError'; reason: 'TOKEN_EXPIRED' };

const result = Result.err<number, DomainError>({
  _tag: 'NotFoundError',
  id: '1',
});

const message = result.match({
  Ok: (value) => `ok:${value}`,
  Err: {
    NotFoundError: (err) => `not-found:${err.id}`,
    UnauthorizedError: (err) => `unauthorized:${err.reason}`,
  },
});
```

## Flujo de errores en NestJS

### 1) Define errores de dominio y mapea a HTTP

```ts
import { HttpStatus } from '@nestjs/common';
import { createHttpError } from './adapters/nestjs';

type DomainError =
  | { _tag: 'NotFoundError'; id: string }
  | { _tag: 'InvalidEmail'; value: string };

const mapDomainError = (err: DomainError) => {
  switch (err._tag) {
    case 'NotFoundError':
      return createHttpError(
        HttpStatus.NOT_FOUND,
        'USER_NOT_FOUND',
        `No existe el usuario ${err.id}`,
      );
    case 'InvalidEmail':
      return createHttpError(
        HttpStatus.BAD_REQUEST,
        'INVALID_EMAIL',
        `Email inválido: ${err.value}`,
      );
  }
};
```

### 2) Convierte `Result` a excepción HTTP en el borde

```ts
import { unwrapResult } from './adapters/nestjs';

const user = unwrapResult(result, mapDomainError);
```

### 3) Activa el filtro global

En `main.ts`:

```ts
import { HttpErrorFilter } from './adapters/nestjs';

app.useGlobalFilters(new HttpErrorFilter());
```

### 4) Default cuando falla (`getOrElse`)

```ts
import { Result } from './core';

const result = Result.err<number, { _tag: 'TestError'; message: string }>({
  _tag: 'TestError',
  message: 'fail',
});

const value = result.getOrElse(0);
const lazyValue = result.getOrElse(() => 42);
```

## ¿Cuándo usar cada parte? (guía rápida)

- **`Result` (core)**: dentro de casos de uso y servicios de dominio. Evita lanzar excepciones en el flujo normal.
- **`map` / `andThen`**: cuando el valor es válido y quieres transformarlo o encadenar pasos que también pueden fallar.
- **`mapError`**: cuando necesitas traducir un error interno a un error del módulo actual (mismo flujo, sin HTTP aún).
- **`match`**: cuando necesitas **decidir** en el acto qué hacer en cada rama y devolver un valor inmediato.
- **`getOrElse`**: valores por defecto en la capa de aplicación (fallback controlado).
- **`getOrThrow` / `unwrapResult`**: solo en los bordes (controllers, handlers, integración), para convertir a excepción/HTTP.
- **`HttpError` + `HttpErrorFilter` (adapter)**: normaliza la salida HTTP para clientes externos.

## Reglas prácticas

- Usa `match` cuando necesites **respuesta inmediata** para ambos caminos.
- Usa `andThen` para **pipeline de validaciones**.
- Usa `map` para **transformar el dato** sin tocar errores.
- Usa `mapError` para **transformar el error** sin tocar valores.
- Usa `getOrThrow` solo en capas de entrada/salida.
- Mantén el error (`E`) **estable** en cada capa de dominio.

## Nota sobre `Ok`/`Err`

`Ok`, `Err` y el union interno **no se exportan**. El único contrato público es
`Result<T, E>` junto con `Result.ok(...)` y `Result.err(...)`.

## Diagramas

Los flujos están documentados en `./diagrams`:

- `result-flow.mmd`: flujo general de uso de `Result`.
- `nestjs-error-flow.mmd`: flujo de errores en NestJS.

## Sugerencias de métodos útiles (no implementados)

Estos métodos pueden añadirse sin chocar con la API actual si se necesitan más flujos:

- `mapBoth(okFn, errFn)` o `bimap`: transformar Ok y Err en una sola operación.
- `tap` / `tapError`: ejecutar side-effects sin modificar el `Result`.
- `recover(fn)`: convertir ciertos errores a un `Ok` (fallback controlado).
- `unwrapOrElse(fn)`: variante perezosa de `getOrElse` con acceso al error.
- `filter(predicate, errFactory)`: convertir `Ok` a `Err` si no cumple una condición.
