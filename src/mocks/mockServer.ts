import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import type { ApiErrorBody } from '@/types/api/api.types';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface MockRequest {
  method: HttpMethod;
  path: string;
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  body: unknown;
  headers: AxiosHeaders;
}

export interface MockResponse {
  status?: number;
  data?: unknown;
}

export type MockHandler = (request: MockRequest) => MockResponse | Promise<MockResponse>;

export interface MockRoute {
  method: HttpMethod;
  /** Express-style path, e.g. "/employees/:id". */
  path: string;
  handler: MockHandler;
}

/** Thrown by handlers to produce an error response with the backend's error body contract. */
export class MockHttpError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message ?? `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

function compile(path: string) {
  const keys: string[] = [];
  const pattern = path.replace(/:([A-Za-z]+)/g, (_, key: string) => {
    keys.push(key);
    return '([^/]+)';
  });
  const regex = new RegExp(`^${pattern}/?$`);
  return (candidate: string): Record<string, string> | null => {
    const match = regex.exec(candidate);
    if (!match) return null;
    return Object.fromEntries(
      keys.map((key, index) => [key, decodeURIComponent(match[index + 1] ?? '')]),
    );
  };
}

function parseBody(data: unknown): unknown {
  if (typeof data !== 'string' || data === '') return data;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

function toQuery(params: unknown): Record<string, string | undefined> {
  if (!params || typeof params !== 'object') return {};
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      value === undefined || value === null ? undefined : String(value),
    ]),
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return { data, status, statusText: String(status), headers: {}, config, request: {} };
}

/** An Axios adapter that answers requests from in-memory route handlers. */
export function createMockAdapter(routes: MockRoute[], latencyMs: number): AxiosAdapter {
  const compiled = routes.map((route) => ({ ...route, match: compile(route.path) }));

  return async (config) => {
    await sleep(latencyMs);

    const method = (config.method ?? 'get').toUpperCase() as HttpMethod;
    const path = (config.url ?? '').split('?')[0] ?? '';

    for (const route of compiled) {
      if (route.method !== method) continue;
      const params = route.match(path);
      if (!params) continue;

      try {
        const result = await route.handler({
          method,
          path,
          params,
          query: toQuery(config.params),
          body: parseBody(config.data),
          headers: AxiosHeaders.from(config.headers),
        });
        return respond(config, result.status ?? 200, result.data ?? null);
      } catch (error) {
        if (!(error instanceof MockHttpError)) throw error;
        const response = respond(config, error.status, error.body);
        throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, {}, response);
      }
    }

    const response = respond(config, 404, { message: `No mock for ${method} ${path}` });
    throw new AxiosError('Not found', AxiosError.ERR_BAD_REQUEST, config, {}, response);
  };
}
