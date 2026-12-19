import type { ID } from '@/types/common/common.types';

export const CUSTOMIZATION_ENDPOINTS = {
  branding: '/customization/branding',
  brandingVersions: '/customization/branding/versions',
  brandingRestore: (versionId: ID) => `/customization/branding/versions/${versionId}/restore`,
  addOns: '/customization/add-ons',
  addOn: (addOnId: ID) => `/customization/add-ons/${addOnId}`,
  addOnInstall: (addOnId: ID) => `/customization/add-ons/${addOnId}/install`,
  customModules: '/customization/custom-modules',
  customModule: (moduleId: ID) => `/customization/custom-modules/${moduleId}`,
  workflows: '/customization/workflows',
  workflowDraft: (workflowId: ID) => `/customization/workflows/${workflowId}/draft`,
  workflowPublish: (workflowId: ID) => `/customization/workflows/${workflowId}/publish`,
} as const;

export const CUSTOMIZATION_ROUTES = {
  branding: '/admin/branding',
  addOns: '/admin/add-ons',
  workflows: '/admin/workflows',
} as const;
