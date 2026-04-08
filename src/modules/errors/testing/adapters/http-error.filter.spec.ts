import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { createHttpError } from '../../adapters/nestjs/http-error';
import { HttpErrorFilter } from '../../adapters/nestjs/http-error.filter';

describe('HttpErrorFilter', () => {
  const makeHost = (url = '/test') => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const request = { url };

    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;

    return { host, response };
  };

  it('normaliza un HttpError de dominio', () => {
    const { host, response } = makeHost('/users/1');
    const filter = new HttpErrorFilter();

    filter.catch(
      createHttpError(HttpStatus.NOT_FOUND, 'USER_NOT_FOUND', 'No existe', {
        id: '1',
      }),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'No existe',
        code: 'USER_NOT_FOUND',
        details: { id: '1' },
        path: '/users/1',
        timestamp: expect.any(String),
      }),
    );
  });

  it('normaliza HttpException con payload string', () => {
    const { host, response } = makeHost('/health');
    const filter = new HttpErrorFilter();

    filter.catch(new HttpException('Forbidden', HttpStatus.FORBIDDEN), host);

    expect(response.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.FORBIDDEN,
        message: 'Forbidden',
        path: '/health',
      }),
    );
  });

  it('convierte errores desconocidos a 500 con mensaje estándar', () => {
    const { host, response } = makeHost('/unknown');
    const filter = new HttpErrorFilter();

    filter.catch(new Error('boom'), host);

    expect(response.status).toHaveBeenCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        path: '/unknown',
      }),
    );
  });
});
