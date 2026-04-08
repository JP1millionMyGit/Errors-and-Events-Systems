import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { isHttpError, toHttpException } from './http-error';

/** Payload normalizado para respuestas de error HTTP. */
export type HttpErrorPayload = {
  statusCode: number;
  message: string;
  code?: string;
  details?: unknown;
  path: string;
  timestamp: string;
};

/**
 * Filtro global que normaliza cualquier excepción a un payload consistente.
 * Soporta `HttpError` de dominio y `HttpException` de nestjs.
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  /**
   * Captura excepciones y devuelve un payload estándar.
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const httpException = isHttpError(exception)
      ? toHttpException(exception)
      : exception instanceof HttpException
        ? exception
        : new HttpException(
            'Internal server error',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );

    const status = httpException.getStatus();
    const payload = httpException.getResponse();
    const body = typeof payload === 'string' ? { message: payload } : payload;

    const responseBody: HttpErrorPayload = {
      statusCode: status,
      message:
        typeof (body as { message?: string }).message === 'string'
          ? (body as { message: string }).message
          : 'Unexpected error',
      code: (body as { code?: string }).code,
      details: (body as { details?: unknown }).details,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(responseBody);
  }
}
