import type { AuthorizedEntity, LoginRequest, SessionPayload } from '@/types/auth/auth.types';

import { apiClient } from '../api/apiClient';

export const AUTH_ENDPOINTS = {
  login: '/v1/auth/login',
  refresh: '/v1/auth/refresh',
  logout: '/v1/auth/logout',
  me: '/v1/auth/me',
  entities: '/v1/auth/entities',
  switchEntity: '/v1/auth/switch-entity',
  selectEntity: '/v1/auth/select-entity',
  forgotPassword: '/v1/auth/forgot-password',
  resetPassword: '/v1/auth/reset-password',
} as const;

const noRefresh = { skipAuthRefresh: true };

export const authService = {
  login: (request: LoginRequest) =>
    apiClient.post<SessionPayload>(AUTH_ENDPOINTS.login, request, noRefresh).then((r) => r.data),

  /** Uses the httpOnly refresh cookie; returns a fresh access token and identity. */
  refresh: () =>
    apiClient
      .post<SessionPayload>(AUTH_ENDPOINTS.refresh, undefined, noRefresh)
      .then((r) => r.data),

  logout: () => apiClient.post(AUTH_ENDPOINTS.logout, undefined, noRefresh).then(() => undefined),

  me: async (): Promise<SessionPayload> => {
    const user = await apiClient.get<SessionPayload['user']>(AUTH_ENDPOINTS.me).then((r) => r.data);
    return { accessToken: '', user };
  },

  listEntities: () =>
    apiClient.get<AuthorizedEntity[]>(AUTH_ENDPOINTS.entities).then((r) => r.data),

  switchEntity: (payload: { companyId: string; legalEntityId?: string | null }) =>
    apiClient
      .post<SessionPayload>(AUTH_ENDPOINTS.switchEntity, {
        companyId: payload.companyId,
        legalEntityId: payload.legalEntityId ?? null,
      })
      .then((r) => r.data),

  selectEntity: (payload: {
    selectionToken: string;
    companyId: string;
    legalEntityId?: string | null;
  }) =>
    apiClient
      .post<SessionPayload>(
        AUTH_ENDPOINTS.selectEntity,
        {
          selectionToken: payload.selectionToken,
          companyId: payload.companyId,
          legalEntityId: payload.legalEntityId ?? null,
        },
        noRefresh,
      )
      .then((r) => r.data),

  requestPasswordReset: (email: string) =>
    apiClient.post(AUTH_ENDPOINTS.forgotPassword, { email }, noRefresh).then(() => undefined),

  resetPassword: (payload: { token: string; newPassword: string; confirmPassword: string }) =>
    apiClient
      .post(
        AUTH_ENDPOINTS.resetPassword,
        {
          token: payload.token,
          newPassword: payload.newPassword,
          confirmPassword: payload.confirmPassword,
        },
        noRefresh,
      )
      .then(() => undefined),
};
