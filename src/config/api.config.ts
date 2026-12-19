import { env } from './environment';

export const API_CONFIG = {
  baseURL: env.VITE_API_BASE_URL,
  // Remote UAT SQL + parallel My Space calls often exceed 30s; abort storms surface as TaskCanceledException.
  timeoutMs: 90_000,
  withCredentials: true,
  headers: {
    clientId: 'X-Client-Id',
    requestId: 'X-Request-Id',
  },
} as const;

export const SOCKET_CONFIG = {
  url: env.VITE_SOCKET_URL,
  path: '/socket.io',
  reconnectionAttempts: 10,
} as const;
