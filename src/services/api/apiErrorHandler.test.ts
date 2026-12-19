import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';

import { ApiError, normalizeApiError } from './apiErrorHandler';

const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

function httpError(status: number, data: unknown) {
  return new AxiosError(
    'Request failed',
    'ERR_BAD_RESPONSE',
    config,
    {},
    {
      status,
      statusText: '',
      headers: {},
      config,
      data,
    },
  );
}

describe('normalizeApiError', () => {
  it('maps HTTP status and body to a typed error', () => {
    const error = normalizeApiError(
      httpError(422, {
        code: 'VALIDATION',
        message: 'Invalid',
        fieldErrors: { workEmail: ['Taken', 'Other'], phone: 'Bad' },
      }),
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe('validation');
    expect(error.status).toBe(422);
    expect(error.fieldErrors).toEqual({ workEmail: 'Taken', phone: 'Bad' });
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [503, 'server'],
  ])('maps %i to %s with a default message', (status, kind) => {
    const error = normalizeApiError(httpError(status, undefined));
    expect(error.kind).toBe(kind);
    expect(error.message.length).toBeGreaterThan(0);
  });

  it('distinguishes timeouts from network failures', () => {
    expect(normalizeApiError(new AxiosError('t', 'ECONNABORTED', config)).kind).toBe('timeout');
    expect(normalizeApiError(new AxiosError('n', 'ERR_NETWORK', config)).kind).toBe('network');
  });

  it('wraps unknown errors and passes ApiError through', () => {
    expect(normalizeApiError(new Error('boom')).message).toBe('boom');
    const apiError = new ApiError({ kind: 'server', message: 'x' });
    expect(normalizeApiError(apiError)).toBe(apiError);
  });
});
