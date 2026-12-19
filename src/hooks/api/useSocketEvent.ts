import { useEffect, useRef } from 'react';

import { socketManager } from '@/services/socket/socketManager';
import type { ServerEventName, ServerToClientEvents } from '@/services/socket/socketEvents';

/** Subscribes to a server event for the lifetime of the component. */
export function useSocketEvent<E extends ServerEventName>(
  event: E,
  handler: ServerToClientEvents[E],
): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const listener = ((...args: Parameters<ServerToClientEvents[E]>) =>
      (handlerRef.current as (...a: typeof args) => void)(...args)) as ServerToClientEvents[E];
    return socketManager.on(event, listener);
  }, [event]);
}
