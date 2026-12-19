import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { globalOnboardingApi } from '../services/globalOnboarding.api';
import type {
  CloneGobConfigurationPayload,
  CreateGobConfigurationPayload,
  CreateGobStagePayload,
  GobConfigurationDetail,
  GobPackListFilters,
  ImportGobTemplatePayload,
  UpdateGobStagePayload,
  UseGobTemplatePayload,
} from '../types/globalOnboarding.types';

import type {
  SaveGobStageConfigurationPayload,
  UpdateGobConfigurationPayload,
} from '../types/stageConfiguration.types';

export const globalOnboardingKeys = {
  all: ['global-onboarding'] as const,
  countries: () => [...globalOnboardingKeys.all, 'countries'] as const,
  stageLibrary: () => [...globalOnboardingKeys.all, 'stage-library'] as const,
  facets: () => [...globalOnboardingKeys.all, 'facets'] as const,
  templates: () => [...globalOnboardingKeys.all, 'templates'] as const,
  configurations: (params?: GobPackListFilters) =>
    [...globalOnboardingKeys.all, 'configurations', params ?? {}] as const,
  byCountry: (countryCode: string) =>
    [...globalOnboardingKeys.all, 'country-config', countryCode.toUpperCase()] as const,
  byId: (id: string) => [...globalOnboardingKeys.all, 'config-id', id] as const,
  preview: (id: string) => [...globalOnboardingKeys.all, 'preview', id] as const,
  versions: (id: string) => [...globalOnboardingKeys.all, 'versions', id] as const,
  audit: (id: string) => [...globalOnboardingKeys.all, 'audit', id] as const,
  stageConfig: (configId: string, stageId: string) =>
    [...globalOnboardingKeys.all, 'stage-config', configId, stageId] as const,
};

export function useGobCountries() {
  return useQuery({
    queryKey: globalOnboardingKeys.countries(),
    queryFn: () => globalOnboardingApi.getCountries(),
    staleTime: 30_000,
  });
}

export function useGobStageLibrary() {
  return useQuery({
    queryKey: globalOnboardingKeys.stageLibrary(),
    queryFn: () => globalOnboardingApi.getStageLibrary(),
    staleTime: 60_000,
  });
}

export function useGobPackFacets() {
  return useQuery({
    queryKey: globalOnboardingKeys.facets(),
    queryFn: () => globalOnboardingApi.getPackFacets(),
    staleTime: 20_000,
  });
}

export function useGobStarterTemplates() {
  return useQuery({
    queryKey: globalOnboardingKeys.templates(),
    queryFn: () => globalOnboardingApi.getStarterTemplates(),
    staleTime: 300_000,
  });
}

export function useGobConfigurations(params?: GobPackListFilters) {
  return useQuery({
    queryKey: globalOnboardingKeys.configurations(params),
    queryFn: () => globalOnboardingApi.listConfigurations(params),
    staleTime: 15_000,
  });
}

export function useGobConfiguration(countryCode: string, selectedPackId: string | null) {
  return useQuery({
    queryKey: selectedPackId
      ? globalOnboardingKeys.byId(selectedPackId)
      : globalOnboardingKeys.byCountry(countryCode),
    queryFn: () =>
      selectedPackId
        ? globalOnboardingApi.getConfigurationById(selectedPackId)
        : globalOnboardingApi.getConfigurationByCountry(countryCode),
    enabled: Boolean(selectedPackId || countryCode),
  });
}

export function useGobFlowPreview(configurationId: string | null, open: boolean) {
  return useQuery({
    queryKey: globalOnboardingKeys.preview(configurationId ?? ''),
    queryFn: () => globalOnboardingApi.previewConfiguration(configurationId!),
    enabled: open && Boolean(configurationId),
  });
}

export function useGobVersions(configurationId: string | null, open: boolean) {
  return useQuery({
    queryKey: globalOnboardingKeys.versions(configurationId ?? ''),
    queryFn: () => globalOnboardingApi.listVersions(configurationId!),
    enabled: open && Boolean(configurationId),
  });
}

export function useGobAuditLogs(configurationId: string | null, open: boolean) {
  return useQuery({
    queryKey: globalOnboardingKeys.audit(configurationId ?? ''),
    queryFn: () => globalOnboardingApi.listAuditLogs(configurationId!),
    enabled: open && Boolean(configurationId),
  });
}

function invalidatePackLists(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: globalOnboardingKeys.countries() });
  void qc.invalidateQueries({ queryKey: globalOnboardingKeys.facets() });
  void qc.invalidateQueries({ queryKey: [...globalOnboardingKeys.all, 'configurations'] });
}

function syncConfigurationCaches(
  qc: ReturnType<typeof useQueryClient>,
  updated: GobConfigurationDetail,
) {
  qc.setQueryData(globalOnboardingKeys.byId(updated.id), updated);
  if (updated.isDefault) {
    qc.setQueryData(globalOnboardingKeys.byCountry(updated.countryCode), updated);
  }
  void qc.invalidateQueries({ queryKey: globalOnboardingKeys.versions(updated.id) });
  void qc.invalidateQueries({ queryKey: globalOnboardingKeys.audit(updated.id) });
  invalidatePackLists(qc);
}

export function useCreateGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGobConfigurationPayload) =>
      globalOnboardingApi.createConfiguration(payload),
    onSuccess: (created) => syncConfigurationCaches(qc, created),
  });
}

export function useUseStarterTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateCode,
      payload,
    }: {
      templateCode: string;
      payload: UseGobTemplatePayload;
    }) => globalOnboardingApi.useStarterTemplate(templateCode, payload),
    onSuccess: (created) => syncConfigurationCaches(qc, created),
  });
}

export function useImportGobTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ImportGobTemplatePayload) =>
      globalOnboardingApi.importTemplate(payload),
    onSuccess: (created) => syncConfigurationCaches(qc, created),
  });
}

export function useCloneGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CloneGobConfigurationPayload }) =>
      globalOnboardingApi.cloneConfiguration(id, payload),
    onSuccess: (cloned) => syncConfigurationCaches(qc, cloned),
  });
}

export function useArchiveGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalOnboardingApi.archiveConfiguration(id),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useRestoreGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalOnboardingApi.restoreConfiguration(id),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useRestoreGobVersionToDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      versionId,
    }: {
      configurationId: string;
      versionId: string;
    }) => globalOnboardingApi.restoreVersionToDraft(configurationId, versionId),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useDeleteDraftGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalOnboardingApi.deleteDraftConfiguration(id),
    onSuccess: () => invalidatePackLists(qc),
  });
}

export function useAddGobStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      payload,
    }: {
      configurationId: string;
      payload: CreateGobStagePayload;
    }) => globalOnboardingApi.addStage(configurationId, payload),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useUpdateGobStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      stageId,
      payload,
    }: {
      configurationId: string;
      stageId: string;
      payload: UpdateGobStagePayload;
    }) => globalOnboardingApi.updateStage(configurationId, stageId, payload),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useDuplicateGobStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ configurationId, stageId }: { configurationId: string; stageId: string }) =>
      globalOnboardingApi.duplicateStage(configurationId, stageId),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useDeleteGobStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ configurationId, stageId }: { configurationId: string; stageId: string }) =>
      globalOnboardingApi.deleteStage(configurationId, stageId),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useReorderGobStages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      orderedStageIds,
    }: {
      configurationId: string;
      orderedStageIds: string[];
    }) => globalOnboardingApi.reorderStages(configurationId, orderedStageIds),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useResetGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (configurationId: string) =>
      globalOnboardingApi.resetConfiguration(configurationId),
    onSuccess: (updated) => {
      syncConfigurationCaches(qc, updated);
      qc.invalidateQueries({ queryKey: [...globalOnboardingKeys.all, 'stageConfig'] });
    },
  });
}

export function useSyncGobLegacyMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (configurationId: string) =>
      globalOnboardingApi.syncLegacyMapping(configurationId),
    onSuccess: (result) => {
      syncConfigurationCaches(qc, result.configuration);
      qc.invalidateQueries({ queryKey: [...globalOnboardingKeys.all, 'stageConfig'] });
    },
  });
}

export function useValidateGobConfiguration() {
  return useMutation({
    mutationFn: (configurationId: string) =>
      globalOnboardingApi.validateConfiguration(configurationId),
  });
}

export function useGobStageConfiguration(configurationId: string | null, stageId: string | null) {
  return useQuery({
    queryKey: globalOnboardingKeys.stageConfig(configurationId ?? '', stageId ?? ''),
    queryFn: () => globalOnboardingApi.getStageConfiguration(configurationId!, stageId!),
    enabled: Boolean(configurationId && stageId),
    staleTime: 10_000,
  });
}

export function useUpdateGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateGobConfigurationPayload }) =>
      globalOnboardingApi.updateConfiguration(id, payload),
    onSuccess: (updated) => syncConfigurationCaches(qc, updated),
  });
}

export function useSaveGobStageConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      stageId,
      payload,
    }: {
      configurationId: string;
      stageId: string;
      payload: SaveGobStageConfigurationPayload;
    }) => globalOnboardingApi.saveStageConfiguration(configurationId, stageId, payload),
    onSuccess: (saved) => {
      qc.setQueryData(
        globalOnboardingKeys.stageConfig(saved.configurationId, saved.stageId),
        saved,
      );
      void qc.invalidateQueries({ queryKey: globalOnboardingKeys.byId(saved.configurationId) });
      void qc.invalidateQueries({ queryKey: globalOnboardingKeys.audit(saved.configurationId) });
      invalidatePackLists(qc);
    },
  });
}

export function useValidateGobStage() {
  return useMutation({
    mutationFn: ({ configurationId, stageId }: { configurationId: string; stageId: string }) =>
      globalOnboardingApi.validateStageConfiguration(configurationId, stageId),
  });
}

export function usePublishGobConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      configurationId,
      changeSummary,
    }: {
      configurationId: string;
      changeSummary?: string;
    }) => globalOnboardingApi.publishConfiguration(configurationId, changeSummary),
    onSuccess: (result) => syncConfigurationCaches(qc, result.configuration),
  });
}
