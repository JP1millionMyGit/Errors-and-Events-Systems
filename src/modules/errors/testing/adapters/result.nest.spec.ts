import { HttpException, HttpStatus } from '@nestjs/common';
import { createResult } from '../../core';
import { createHttpError } from '../../adapters/nestjs/http-error';
import { unwrapResult } from '../../adapters/nestjs/result.nest';

describe('unwrapResult (nestjs adapter)', () => {
  type DomainError =
    | { _tag: 'NotFoundError'; id: string }
    | { _tag: 'ValidationError'; field: string };

  it('retorna el valor cuando Result es Ok y no invoca mapError', () => {
    const result = createResult.ok<number, DomainError>(42);
    const mapError = jest.fn((error: DomainError) =>
      createHttpError(HttpStatus.BAD_REQUEST, 'DOMAIN_ERROR', error._tag),
    );

    const value = unwrapResult(result, mapError);

    expect(value).toBe(42);
    expect(mapError).not.toHaveBeenCalled();
  });

  it('lanza HttpException mapeada cuando Result es Err', () => {
    const result = createResult.err<number, DomainError>({
      _tag: 'NotFoundError',
      id: 'user-1',
    });

    const mapError = jest.fn((error: DomainError) =>
      createHttpError(
        HttpStatus.NOT_FOUND,
        'USER_NOT_FOUND',
        `Usuario no encontrado: ${error._tag === 'NotFoundError' ? error.id : 'unknown'}`,
        { source: 'user-repository' },
      ),
    );

    try {
      unwrapResult(result, mapError);
      fail('Se esperaba HttpException');
    } catch (error) {
      expect(mapError).toHaveBeenCalledTimes(1);
      expect(error).toBeInstanceOf(HttpException);

      const httpError = error as HttpException;
      expect(httpError.getStatus()).toBe(HttpStatus.NOT_FOUND);
      expect(httpError.getResponse()).toEqual({
        code: 'USER_NOT_FOUND',
        message: 'Usuario no encontrado: user-1',
        details: { source: 'user-repository' },
      });
    }
  });
});
