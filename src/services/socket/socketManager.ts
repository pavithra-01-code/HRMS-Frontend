import { SOCKET_CONFIG } from '@/config/api.config';
import { useNotificationStore } from '@/stores/notification/notification.store';

import { tokenManager } from '../auth/tokenManager';

import { createSocket, type AppSocket } from './socketClient';
import type { ServerEventName, ServerToClientEvents } from './socketEvents';

type AnyHandler = (...args: never[]) => void;

let socket: AppSocket | null = null;
const subscriptions = new Map<ServerEventName, Set<AnyHandler>>();

function setStatus(status: 'disconnected' | 'connecting' | 'connected') {
  useNotificationStore.getState().setSocketStatus(status);
}

// Socket.IO's listener typing cannot follow a generic event name, hence the casts below.
function attach(target: AppSocket, event: ServerEventName, handler: AnyHandler) {
  target.on(event, handler as never);
}

/**
 * The only owner of the Socket.IO connection. Subscriptions survive reconnects and may be
 * registered before the connection exists. A no-op when VITE_SOCKET_URL is not configured.
 */
export const socketManager = {
  isEnabled: (): boolean => Boolean(SOCKET_CONFIG.url),

  connect(): void {
    if (!SOCKET_CONFIG.url || socket) return;

    socket = createSocket(SOCKET_CONFIG.url, tokenManager.get);
    socket.on('connect', () => setStatus('connected'));
    socket.on('disconnect', () => setStatus('disconnected'));
    for (const [event, handlers] of subscriptions) {
      handlers.forEach((handler) => attach(socket as AppSocket, event, handler));
    }
    setStatus('connecting');
    socket.connect();
  },

  disconnect(): void {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
    setStatus('disconnected');
  },

  /** Subscribes to a server event; returns an unsubscribe function. */
  on<E extends ServerEventName>(event: E, handler: ServerToClientEvents[E]): () => void {
    const handlers = subscriptions.get(event) ?? new Set<AnyHandler>();
    handlers.add(handler);
    subscriptions.set(event, handlers);
    if (socket) attach(socket, event, handler);

    return () => {
      handlers.delete(handler);
      socket?.off(event, handler as never);
    };
  },
};
