import { io, type Socket } from 'socket.io-client';

import { SOCKET_CONFIG } from '@/config/api.config';

import type { ClientToServerEvents, ServerToClientEvents } from './socketEvents';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function createSocket(url: string, getToken: () => string | null): AppSocket {
  return io(url, {
    path: SOCKET_CONFIG.path,
    autoConnect: false,
    withCredentials: true,
    reconnectionAttempts: SOCKET_CONFIG.reconnectionAttempts,
    auth: (callback) => callback({ token: getToken() }),
  });
}
