import { apiClient } from '../api/apiClient';

const TENANT_ENDPOINTS = { config: '/tenant/config' } as const;

export const tenantService = {
  /** Runtime tenant configuration (partial ClientConfig). Validated by resolveClientConfig. */
  getConfig: () => apiClient.get<unknown>(TENANT_ENDPOINTS.config).then((r) => r.data),
};
