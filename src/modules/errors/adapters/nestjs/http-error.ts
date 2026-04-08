import { HttpException, HttpStatus } from '@nestjs/common';

/** Error HTTP tipado y serializable para el borde de NestJS. */
export type HttpError<TCode extends string = string, TDetails = unknown> = {
  _tag: 'HttpError';
  status: HttpStatus;
  code: TCode;
  message: string;
  details?: TDetails;
};

/** Payload estándar para respuestas HTTP. */
export type HttpErrorResponse<
  TCode extends string = string,
  TDetails = unknown,
> = {
  code: TCode;
  message: string;
  details?: TDetails;
};

/** Crea un error HTTP tipado. */
export const createHttpError = <TCode extends string, TDetails = unknown>(
  status: HttpStatus,
  code: TCode,
  message: string,
  details?: TDetails,
): HttpError<TCode, TDetails> => ({
  _tag: 'HttpError',
  status,
  code,
  message,
  details,
});

/** Type guard para `HttpError`. */
export const isHttpError = (error: unknown): error is HttpError => {
  if (!error || typeof error !== 'object') {
    return false;
  }
  return (error as HttpError)._tag === 'HttpError';
};

/** Convierte un `HttpError` en `HttpException` de NestJS. */
export const toHttpException = <TCode extends string, TDetails = unknown>(
  error: HttpError<TCode, TDetails>,
): HttpException =>
  new HttpException(
    {
      code: error.code,
      message: error.message,
      details: error.details,
    } satisfies HttpErrorResponse<TCode, TDetails>,
    error.status,
  );
