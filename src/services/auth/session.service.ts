import { useAuthStore } from '@/stores/auth/auth.store';
import { usePermissionStore } from '@/stores/permission/permission.store';
import { resetSessionStores } from '@/stores/resetSessionStores';
import type { AuthorizedEntity, LoginRequest, SessionPayload } from '@/types/auth/auth.types';

import { authService } from './auth.service';
import { tokenManager } from './tokenManager';

type SessionEndListener = () => void;
type EntityChangeListener = () => void;
const sessionEndListeners = new Set<SessionEndListener>();
const entityChangeListeners = new Set<EntityChangeListener>();

function applySession(payload: SessionPayload): void {
  const accessToken = payload.accessToken || tokenManager.get() || '';
  if (payload.accessToken) tokenManager.set(payload.accessToken);
  const user = payload.user;
  const perms = user.permissions || payload.permissions || [];
  const userWithFullName = {
    ...user,
    fullName: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
  };
  usePermissionStore.getState().setPermissions(perms, user.roles ?? [], {
    isSystemAdmin: user.isSystemAdmin === true,
  });
  useAuthStore.getState().setAuthenticated(userWithFullName);
  void accessToken;
}

/** Orchestrates the session lifecycle across the token manager and the auth/permission stores. */
export const sessionService = {
  async login(request: LoginRequest): Promise<SessionPayload> {
    const payload = await authService.login(request);
    if (payload.requiresEntitySelection) return payload;
    applySession(payload);
    return payload;
  },

  /** Restores a session from the refresh cookie. Resolves false when there is none. */
  async restore(): Promise<boolean> {
    try {
      applySession(await authService.refresh());
      return true;
    } catch {
      useAuthStore.getState().setAnonymous();
      return false;
    }
  },

  /** Used by the API interceptor: refreshes and returns the new access token. */
  async refreshAccessToken(): Promise<string> {
    const payload = await authService.refresh();
    applySession(payload);
    return payload.accessToken;
  },

  /** Re-reads identity and permissions, e.g. after a "permissions.updated" socket event. */
  async reloadPermissions(): Promise<void> {
    applySession(await authService.me());
  },

  async listEntities(): Promise<AuthorizedEntity[]> {
    return authService.listEntities();
  },

  async switchEntity(payload: {
    companyId: string;
    legalEntityId?: string | null;
  }): Promise<void> {
    applySession(await authService.switchEntity(payload));
    entityChangeListeners.forEach((listener) => listener());
  },

  async selectEntity(payload: {
    selectionToken: string;
    companyId: string;
    legalEntityId?: string | null;
  }): Promise<void> {
    applySession(await authService.selectEntity(payload));
    entityChangeListeners.forEach((listener) => listener());
  },

  async logout(): Promise<void> {
    try {
      await authService.logout();
    } finally {
      sessionService.end();
    }
  },

  /** Clears all session state locally and notifies listeners (query cache, socket). */
  end(): void {
    tokenManager.clear();
    resetSessionStores();
    useAuthStore.getState().setAnonymous();
    sessionEndListeners.forEach((listener) => listener());
  },

  onSessionEnd(listener: SessionEndListener): () => void {
    sessionEndListeners.add(listener);
    return () => {
      sessionEndListeners.delete(listener);
    };
  },

  onEntityChanged(listener: EntityChangeListener): () => void {
    entityChangeListeners.add(listener);
    return () => {
      entityChangeListeners.delete(listener);
    };
  },
};
