import { HttpException, HttpStatus } from '@nestjs/common';
import {
  createHttpError,
  isHttpError,
  toHttpException,
} from '../../adapters/nestjs/http-error';

describe('http-error helpers', () => {
  it('createHttpError construye un error HTTP tipado', () => {
    const error = createHttpError(
      HttpStatus.BAD_REQUEST,
      'INVALID_INPUT',
      'Payload inválido',
      { field: 'email' },
    );

    expect(error).toEqual({
      _tag: 'HttpError',
      status: HttpStatus.BAD_REQUEST,
      code: 'INVALID_INPUT',
      message: 'Payload inválido',
      details: { field: 'email' },
    });
  });

  it('isHttpError detecta correctamente el tipo', () => {
    const httpError = createHttpError(
      HttpStatus.NOT_FOUND,
      'NOT_FOUND',
      'No encontrado',
    );

    expect(isHttpError(httpError)).toBe(true);
    expect(isHttpError(null)).toBe(false);
    expect(isHttpError('x')).toBe(false);
    expect(isHttpError({ _tag: 'OtherError' })).toBe(false);
  });

  it('toHttpException convierte HttpError a HttpException preservando status/payload', () => {
    const error = createHttpError(
      HttpStatus.CONFLICT,
      'EMAIL_TAKEN',
      'Email en uso',
      { email: 'taken@mail.com' },
    );

    const exception = toHttpException(error);

    expect(exception).toBeInstanceOf(HttpException);
    expect(exception.getStatus()).toBe(HttpStatus.CONFLICT);
    expect(exception.getResponse()).toEqual({
      code: 'EMAIL_TAKEN',
      message: 'Email en uso',
      details: { email: 'taken@mail.com' },
    });
  });
});
