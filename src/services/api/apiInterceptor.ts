import { isAxiosError, type AxiosInstance } from 'axios';

import { API_CONFIG } from '@/config/api.config';
import { useClientStore } from '@/stores/client/client.store';
import { useUiStore } from '@/stores/ui/ui.store';

import { useAuthStore } from '@/stores/auth/auth.store';

import { tokenManager } from '../auth/tokenManager';

import { normalizeApiError } from './apiErrorHandler';

export interface InterceptorOptions {
  /** Obtains a new access token (refresh-token cookie flow). */
  refreshSession: () => Promise<string>;
  /** Called once when refreshing fails: the session is over. */
  onSessionExpired: () => void;
}

/** Attaches request headers and the single-flight 401 refresh-and-replay behaviour. */
export function setupInterceptors(client: AxiosInstance, options: InterceptorOptions): () => void {
  let refreshInFlight: Promise<string> | null = null;

  const requestId = client.interceptors.request.use((config) => {
    const token = tokenManager.get();
    const url = `${config.baseURL ?? ''}${config.url ?? ''}`;
    const isCandidatePortal = url.includes('candidate-onboarding-portal');
    if (token && !config.skipAuthRefresh && !isCandidatePortal) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    // FormData must use multipart with a browser-generated boundary.
    // Clearing the default application/json Content-Type avoids 415s on uploads.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }

    const { clientId, locale } = useClientStore.getState().config;
    config.headers.set(API_CONFIG.headers.clientId, clientId);
    config.headers.set(API_CONFIG.headers.requestId, crypto.randomUUID());
    config.headers.set('Accept-Language', useUiStore.getState().language ?? locale.language);
    const legalEntityId = useAuthStore.getState().user?.legalEntityId;
    if (legalEntityId) {
      config.headers.set('X-Legal-Entity-Id', legalEntityId);
    }
    return config;
  });

  const responseId = client.interceptors.response.use(undefined, async (error: unknown) => {
    const apiError = normalizeApiError(error);
    const config = isAxiosError(error) ? error.config : undefined;

    const canRefresh =
      apiError.kind === 'unauthorized' && config && !config.skipAuthRefresh && !config._retried;

    if (!canRefresh) return Promise.reject(apiError);

    try {
      refreshInFlight ??= options.refreshSession().finally(() => {
        refreshInFlight = null;
      });
      await refreshInFlight;
    } catch {
      options.onSessionExpired();
      return Promise.reject(apiError);
    }

    return client.request({ ...config, _retried: true });
  });

  return () => {
    client.interceptors.request.eject(requestId);
    client.interceptors.response.eject(responseId);
  };
}
