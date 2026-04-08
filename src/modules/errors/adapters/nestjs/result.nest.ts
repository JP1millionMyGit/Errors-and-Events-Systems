import type { Result } from '../../core';
import { HttpError, toHttpException } from './http-error';

/** Mapea errores de dominio a errores HTTP tipados. */
export type HttpErrorMapper<E> = (error: E) => HttpError;

/**
 * Desenvuelve un `Result` lanzando `HttpException` cuando es `Err`.
 * Útil en controllers/handlers como borde de la aplicación.
 */
export const unwrapResult = <T, E extends { _tag: string }>(
  result: Result<T, E>,
  mapError: HttpErrorMapper<E>,
): T => result.getOrThrow((error) => toHttpException(mapError(error)));
