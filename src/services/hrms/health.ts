import { apiGet } from './client';

export type HealthStatus = {
  status: string;
  api: string;
  version: string;
  databaseConfigured: boolean;
};

export type MetaInfo = {
  name: string;
  contract: string;
  status: string;
};

export const healthApi = {
  get: () => apiGet<HealthStatus>("/health"),
  meta: () => apiGet<MetaInfo>("/api/v1/meta")
};
