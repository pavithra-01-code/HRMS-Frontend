import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { tokenManager } from '../auth/tokenManager';

import { ApiError } from './apiErrorHandler';
import { setupInterceptors } from './apiInterceptor';

const VALID_TOKEN = 'fresh-token';

/** Adapter that answers 401 unless the request carries the fresh token. */
const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const response = { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
  if (config.headers.get('Authorization') === `Bearer ${VALID_TOKEN}`) return response;
  throw new AxiosError(
    'Unauthorized',
    'ERR_BAD_REQUEST',
    config,
    {},
    {
      ...response,
      status: 401,
      data: {},
    },
  );
};

function setup(refreshSession: () => Promise<string>) {
  const client = axios.create({ adapter });
  const onSessionExpired = vi.fn();
  const eject = setupInterceptors(client, { refreshSession, onSessionExpired });
  return { client, onSessionExpired, eject };
}

afterEach(() => tokenManager.clear());

describe('setupInterceptors', () => {
  it('refreshes once for concurrent 401s and replays every request', async () => {
    tokenManager.set('expired-token');
    const refreshSession = vi.fn(async () => {
      tokenManager.set(VALID_TOKEN);
      return VALID_TOKEN;
    });
    const { client } = setup(refreshSession);

    const results = await Promise.all([client.get('/a'), client.get('/b'), client.get('/c')]);

    expect(results.map((result) => result.status)).toEqual([200, 200, 200]);
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it('ends the session when refreshing fails', async () => {
    const { client, onSessionExpired } = setup(() => Promise.reject(new Error('no session')));

    await expect(client.get('/a')).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('does not refresh requests marked skipAuthRefresh', async () => {
    const refreshSession = vi.fn(async () => VALID_TOKEN);
    const { client } = setup(refreshSession);

    await expect(client.post('/auth/login', {}, { skipAuthRefresh: true })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
