import type { ID } from '@/types/common/common.types';

export interface NotificationPushedPayload {
  id: ID;
  title: string;
  body?: string;
  link?: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export interface EntityChangedPayload {
  /** Resource name matching the module's query key root, e.g. "employee". */
  resource: string;
  id?: ID;
  action: 'created' | 'updated' | 'deleted';
}

/** Typed catalogue of server → client events. */
export interface ServerToClientEvents {
  'notification.pushed': (payload: NotificationPushedPayload) => void;
  'entity.changed': (payload: EntityChangedPayload) => void;
  'permissions.updated': () => void;
}

/** Typed catalogue of client → server events. */
export interface ClientToServerEvents {
  'presence.ping': () => void;
}

export type ServerEventName = keyof ServerToClientEvents;
