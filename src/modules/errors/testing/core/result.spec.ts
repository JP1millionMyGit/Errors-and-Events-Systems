import { createResult } from '../../core';

describe('createResult', () => {
  type TestError = { _tag: 'TestError'; message: string };

  it('ok/err crean createResultados y isOk/isErr responde correctamente', () => {
    const okcreateResult = createResult.ok<number, TestError>(1);
    const errcreateResult = createResult.err<number, TestError>({
      _tag: 'TestError',
      message: 'fail',
    });

    expect(okcreateResult.isOk()).toBe(true);
    expect(okcreateResult.isErr()).toBe(false);
    expect(errcreateResult.isOk()).toBe(false);
    expect(errcreateResult.isErr()).toBe(true);
  });

  it('match obliga a definir Ok y Err', () => {
    const okcreateResult = createResult.ok<number, TestError>(7);
    const errcreateResult = createResult.err<number, TestError>({
      _tag: 'TestError',
      message: 'oops',
    });

    expect(
      okcreateResult.match({
        Ok: (value) => value + 1,
        Err: {
          TestError: () => 0,
        },
      }),
    ).toBe(8);
    expect(
      errcreateResult.match({
        Ok: () => 0,
        Err: {
          TestError: () => 0,
        },
      }),
    ).toBe(0);
  });

  it('match soporta manejo exhaustivo de errores discriminados', () => {
    type DomainError =
      | { _tag: 'NotFoundError'; id: string }
      | { _tag: 'UnauthorizedError'; reason: 'TOKEN_EXPIRED' };

    const errcreateResult = createResult.err<number, DomainError>({
      _tag: 'NotFoundError',
      id: '1',
    });

    const message = errcreateResult.match({
      Ok: (value) => `ok:${value}`,
      Err: {
        NotFoundError: (err) => `not-found:${err.id}`,
        UnauthorizedError: (err) => `unauthorized:${err.reason}`,
      },
    });

    expect(message).toBe('not-found:1');
  });

  it('map transforma el valor cuando es Ok', () => {
    const result = createResult
      .ok<number, TestError>(2)
      .map((value) => value * 2);

    expect(result.isOk()).toBe(true);
    expect(
      result.match({
        Ok: (value) => value,
        Err: {
          TestError: () => 0,
        },
      }),
    ).toBe(4);
  });

  it('mapError transforma el error cuando es Err', () => {
    type AnotherError = { _tag: 'AnotherError'; reason: string };

    const errcreateResult = createResult
      .err<number, TestError>({
        _tag: 'TestError',
        message: 'fail',
      })
      .mapError<AnotherError>((err) => ({
        _tag: 'AnotherError',
        reason: `mapped:${err.message}`,
      }));

    expect(errcreateResult.isErr()).toBe(true);
    expect(
      errcreateResult.match({
        Ok: () => 'ok',
        Err: {
          AnotherError: (err) => err.reason,
        },
      }),
    ).toBe('mapped:fail');
  });

  it('andThen encadena cuando es Ok y mantiene Err', () => {
    const okcreateResult = createResult
      .ok<number, TestError>(2)
      .andThen((value) => createResult.ok<number, TestError>(value + 1));
    const errcreateResult = createResult
      .err<number, TestError>({
        _tag: 'TestError',
        message: 'fail',
      })
      .andThen((value) => createResult.ok<number, TestError>(value + 1));

    expect(okcreateResult.isOk()).toBe(true);
    expect(
      okcreateResult.match({
        Ok: (value) => value,
        Err: {
          TestError: () => 0,
        },
      }),
    ).toBe(3);
    expect(errcreateResult.isErr()).toBe(true);
  });

  it('getOrThrow retorna el valor o lanza un error', () => {
    const okcreateResult = createResult.ok<number, TestError>(5);
    const errcreateResult = createResult.err<number, TestError>({
      _tag: 'TestError',
      message: 'boom',
    });

    expect(okcreateResult.getOrThrow()).toBe(5);
    expect(() => errcreateResult.getOrThrow()).toThrow('boom');
  });

  it('getOrThrow permite mapear el error', () => {
    const errcreateResult = createResult.err<number, TestError>({
      _tag: 'TestError',
      message: 'custom',
    });

    expect(() =>
      errcreateResult.getOrThrow((err) => new Error(`E:${err.message}`)),
    ).toThrow('E:custom');
  });

  it('getOrElse retorna el valor o el default', () => {
    const okcreateResult = createResult.ok<number, TestError>(8);
    const errcreateResult = createResult.err<number, TestError>({
      _tag: 'TestError',
      message: 'fail',
    });

    expect(okcreateResult.getOrElse(10)).toBe(8);
    expect(errcreateResult.getOrElse(10)).toBe(10);
    expect(errcreateResult.getOrElse(() => 20)).toBe(20);
  });
});
