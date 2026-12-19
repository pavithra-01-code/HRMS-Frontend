import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { CUSTOMIZATION_ENDPOINTS } from '../constants/customization.constants';
import type {
  AddOn,
  AddOnsOverview,
  CustomModule,
  CustomModuleStatusPayload,
  NewCustomModulePayload,
  ToggleAddOnPayload,
} from '../types/addOns.types';
import type {
  BrandingOverview,
  BrandingVersion,
  PublishBrandingPayload,
} from '../types/branding.types';
import type { SaveWorkflowPayload, Workflow } from '../types/workflows.types';

export const brandingService = {
  overview: () =>
    apiClient.get<BrandingOverview>(CUSTOMIZATION_ENDPOINTS.branding).then((r) => r.data),

  publish: (payload: PublishBrandingPayload) =>
    apiClient
      .post<BrandingVersion>(CUSTOMIZATION_ENDPOINTS.brandingVersions, payload)
      .then((r) => r.data),

  restore: (versionId: ID) =>
    apiClient
      .post<BrandingVersion>(CUSTOMIZATION_ENDPOINTS.brandingRestore(versionId))
      .then((r) => r.data),
};

export const addOnsService = {
  overview: () => apiClient.get<AddOnsOverview>(CUSTOMIZATION_ENDPOINTS.addOns).then((r) => r.data),

  install: (addOnId: ID) =>
    apiClient.post<AddOn>(CUSTOMIZATION_ENDPOINTS.addOnInstall(addOnId)).then((r) => r.data),

  uninstall: (addOnId: ID) =>
    apiClient.delete<AddOn>(CUSTOMIZATION_ENDPOINTS.addOnInstall(addOnId)).then((r) => r.data),

  toggle: (addOnId: ID, payload: ToggleAddOnPayload) =>
    apiClient.patch<AddOn>(CUSTOMIZATION_ENDPOINTS.addOn(addOnId), payload).then((r) => r.data),

  createModule: (payload: NewCustomModulePayload) =>
    apiClient
      .post<CustomModule>(CUSTOMIZATION_ENDPOINTS.customModules, payload)
      .then((r) => r.data),

  setModuleStatus: (moduleId: ID, payload: CustomModuleStatusPayload) =>
    apiClient
      .patch<CustomModule>(CUSTOMIZATION_ENDPOINTS.customModule(moduleId), payload)
      .then((r) => r.data),
};

export const workflowsService = {
  list: () => apiClient.get<Workflow[]>(CUSTOMIZATION_ENDPOINTS.workflows).then((r) => r.data),

  saveDraft: (workflowId: ID, payload: SaveWorkflowPayload) =>
    apiClient
      .put<Workflow>(CUSTOMIZATION_ENDPOINTS.workflowDraft(workflowId), payload)
      .then((r) => r.data),

  publish: (workflowId: ID, payload: SaveWorkflowPayload) =>
    apiClient
      .post<Workflow>(CUSTOMIZATION_ENDPOINTS.workflowPublish(workflowId), payload)
      .then((r) => r.data),
};
