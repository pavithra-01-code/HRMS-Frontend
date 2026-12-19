import { STORAGE_NAMESPACE } from '@/constants/app.constants';

/** Namespaced key so two clients (or users) on one machine never collide. */
export function buildStorageKey(...parts: string[]): string {
  return [STORAGE_NAMESPACE, ...parts].join(':');
}

function getBackend(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readJSON<T>(key: string, kind: 'local' | 'session' = 'local'): T | null {
  const raw = getBackend(kind)?.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown, kind: 'local' | 'session' = 'local'): void {
  getBackend(kind)?.setItem(key, JSON.stringify(value));
}

export function removeItem(key: string, kind: 'local' | 'session' = 'local'): void {
  getBackend(kind)?.removeItem(key);
}
