import { apiGet, apiPut } from './client';

/** One module's on/off state for the signed-in company (Access Control → Modules). */
export interface CompanyModuleState {
  key: string;
  isEnabled: boolean;
  canDisable: boolean;
  modifiedByName: string | null;
  modifiedDate: string | null;
}

export const companyModuleKeys = {
  all: ['company-modules'] as const,
};

export const companyModulesApi = {
  list: () => apiGet<CompanyModuleState[]>('/api/v1/access/modules'),
  save: (key: string, isEnabled: boolean) =>
    apiPut<CompanyModuleState>(`/api/v1/access/modules/${encodeURIComponent(key)}`, { isEnabled }),
};
