import { apiDelete, apiGet, apiPost, apiPut } from '@/services/hrms/client';

import type {
  CloneGobConfigurationPayload,
  CreateGobConfigurationPayload,
  CreateGobStagePayload,
  GobAuditLog,
  GobConfigurationDetail,
  GobConfigurationSummary,
  GobCountryOption,
  GobFlowPreview,
  GobLegacySyncResult,
  GobPackFacets,
  GobPackListFilters,
  GobPublishResult,
  GobStageLibraryItem,
  GobStarterTemplate,
  GobValidationResult,
  GobVersion,
  ImportGobTemplatePayload,
  UpdateGobStagePayload,
  UseGobTemplatePayload,
} from '../types/globalOnboarding.types';

import type {
  GobStageConfigurationResponse,
  SaveGobStageConfigurationPayload,
  UpdateGobConfigurationPayload,
} from '../types/stageConfiguration.types';

const BASE = '/global-onboarding';

export const globalOnboardingApi = {
  getCountries: () => apiGet<GobCountryOption[]>(`${BASE}/countries`),

  getStageLibrary: () => apiGet<GobStageLibraryItem[]>(`${BASE}/stage-library`),

  listConfigurations: (params?: GobPackListFilters) =>
    apiGet<GobConfigurationSummary[]>(`${BASE}/configurations`, { params }),

  getPackFacets: () => apiGet<GobPackFacets>(`${BASE}/configurations/facets`),

  getStarterTemplates: () => apiGet<GobStarterTemplate[]>(`${BASE}/templates`),

  useStarterTemplate: (templateCode: string, payload: UseGobTemplatePayload) =>
    apiPost<GobConfigurationDetail>(
      `${BASE}/templates/${encodeURIComponent(templateCode)}/use`,
      payload,
    ),

  importTemplate: (payload: ImportGobTemplatePayload) =>
    apiPost<GobConfigurationDetail>(`${BASE}/templates/import`, payload),

  getConfigurationByCountry: (countryCode: string) =>
    apiGet<GobConfigurationDetail>(`${BASE}/configurations/${encodeURIComponent(countryCode)}`, {
      timeout: 120_000,
    }),

  getConfigurationById: (id: string) =>
    apiGet<GobConfigurationDetail>(`${BASE}/configurations/${id}`, { timeout: 120_000 }),

  createConfiguration: (payload: CreateGobConfigurationPayload) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations`, payload),

  updateConfiguration: (id: string, payload: UpdateGobConfigurationPayload) =>
    apiPut<GobConfigurationDetail>(`${BASE}/configurations/${id}`, payload),

  getStageConfiguration: (configurationId: string, stageId: string) =>
    apiGet<GobStageConfigurationResponse>(
      `${BASE}/configurations/${configurationId}/stages/${stageId}/configuration`,
    ),

  saveStageConfiguration: (
    configurationId: string,
    stageId: string,
    payload: SaveGobStageConfigurationPayload,
  ) =>
    apiPut<GobStageConfigurationResponse>(
      `${BASE}/configurations/${configurationId}/stages/${stageId}/configuration`,
      payload,
    ),

  validateStageConfiguration: (configurationId: string, stageId: string) =>
    apiPost<GobValidationResult>(
      `${BASE}/configurations/${configurationId}/stages/${stageId}/validate`,
      {},
    ),

  cloneConfiguration: (id: string, payload: CloneGobConfigurationPayload) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${id}/clone`, payload),

  archiveConfiguration: (id: string) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${id}/archive`, {}),

  restoreConfiguration: (id: string) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${id}/restore`, {}),

  restoreVersionToDraft: (configurationId: string, versionId: string) =>
    apiPost<GobConfigurationDetail>(
      `${BASE}/configurations/${configurationId}/versions/${versionId}/restore-draft`,
      {},
    ),

  deleteDraftConfiguration: (id: string) =>
    apiDelete<{ deleted: boolean; id: string }>(`${BASE}/configurations/${id}`),

  addStage: (configurationId: string, payload: CreateGobStagePayload) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${configurationId}/stages`, payload),

  updateStage: (configurationId: string, stageId: string, payload: UpdateGobStagePayload) =>
    apiPut<GobConfigurationDetail>(
      `${BASE}/configurations/${configurationId}/stages/${stageId}`,
      payload,
    ),

  duplicateStage: (configurationId: string, stageId: string) =>
    apiPost<GobConfigurationDetail>(
      `${BASE}/configurations/${configurationId}/stages/${stageId}/duplicate`,
      {},
    ),

  deleteStage: async (configurationId: string, stageId: string): Promise<GobConfigurationDetail> => {
    await apiDelete(`${BASE}/configurations/${configurationId}/stages/${stageId}`);
    return apiGet<GobConfigurationDetail>(`${BASE}/configurations/${configurationId}`);
  },

  reorderStages: (configurationId: string, orderedStageIds: string[]) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${configurationId}/reorder`, {
      orderedStageIds,
    }),

  resetConfiguration: (configurationId: string) =>
    apiPost<GobConfigurationDetail>(`${BASE}/configurations/${configurationId}/reset`, {}),

  syncLegacyMapping: (configurationId: string) =>
    apiPost<GobLegacySyncResult>(`${BASE}/configurations/${configurationId}/sync-legacy-mapping`, {}),

  validateConfiguration: (configurationId: string) =>
    apiPost<GobValidationResult>(`${BASE}/configurations/${configurationId}/validate`, {}),

  publishConfiguration: (configurationId: string, changeSummary?: string) =>
    apiPost<GobPublishResult>(`${BASE}/configurations/${configurationId}/publish`, {
      changeSummary: changeSummary || null,
    }),

  previewConfiguration: (configurationId: string) =>
    apiGet<GobFlowPreview>(`${BASE}/configurations/${configurationId}/preview`),

  listVersions: (configurationId: string) =>
    apiGet<GobVersion[]>(`${BASE}/configurations/${configurationId}/versions`),

  listAuditLogs: (configurationId: string) =>
    apiGet<GobAuditLog[]>(`${BASE}/configurations/${configurationId}/audit`),
};
