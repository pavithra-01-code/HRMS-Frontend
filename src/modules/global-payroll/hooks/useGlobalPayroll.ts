import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  globalPayrollApi,
  globalPayrollKeys,
  type AssignCountryPack,
  type AssignTemplate,
  type BulkAssignEmployeePayrollSetup,
  type CalculationSettingsLifecycleAction,
  type ComponentListParams,
  type CreateCalculationSettingsVersion,
  type ConfigurationProfileLifecycleAction,
  type ConfigurationProfileListParams,
  type GlobalPayrollConfigurationProfileDetail,
  type GlobalPayrollConfigurationProfileValidation,
  type GlobalPayrollTemplateDetail,
  type GlobalPayrollTemplateValidation,
  type CountryPackLifecycleAction,
  type CountryPackListParams,
  type CreateComponentVersion,
  type CreateCountryPackVersion,
  type CreateFormulaVersion,
  type CreatePayrollPolicyVersion,
  type CreateSalaryStructureVersion,
  type CreateStatutoryRuleVersion,
  type CreateTemplateVersion,
  type EmployeePayrollSetupListParams,
  type CalculationTraceParams,
  type CreateGlobalPayrollRun,
  type GenerateGlobalPayrollPayslips,
  type GlobalPayrollCalculationRequest,
  type FormulaListParams,
  type PayrollRunListParams,
  type PayslipListParams,
  type PayslipTemplateListParams,
  type PayslipTemplateLifecycleAction,
  type PreviewPayslipTemplate,
  type CreatePayslipTemplateVersion,
  type SaveGlobalPayrollPayslipTemplate,
  type FormulaTestRunPayload,
  type LegalEntityListParams,
  type OrganizationListParams,
  type PayrollPolicyListParams,
  type ResolveGlobalPayrollConfigurationProfile,
  type ReviseEmployeePayrollSetup,
  type SalaryStructureListParams,
  type SaveGlobalPayrollCalculationSettings,
  type SaveGlobalPayrollComponent,
  type SaveGlobalPayrollConfigurationProfile,
  type SimulateCalculationSettings,
  type SaveGlobalPayrollConfigurationTemplate,
  type SaveCountryPackEmployeeFieldSchema,
  type SaveGlobalPayrollCountryPack,
  type SaveGlobalPayrollEmployeePayrollSetup,
  type SaveGlobalPayrollFormula,
  type SaveGlobalPayrollLegalEntity,
  type SaveGlobalPayrollOrganization,
  type SaveGlobalPayrollPolicy,
  type SaveGlobalPayrollSalaryStructure,
  type SaveGlobalPayrollStatutoryRule,
  type SaveGlobalPayrollTimeMastersMapping,
  type SaveTemplateConfiguration,
  type SimulateSalaryStructurePayload,
  type SimulateStatutoryRulePayload,
  type StatutoryRuleListParams,
  type TemplateLifecycleAction,
  type TemplateListParams,
  type ValidateFormulaPayload,
  type ValidatePayrollPolicyPayload,
  type ValidateSalaryStructurePayload,
  type ValidateStatutoryRulePayload,
} from '@/services/hrms/globalPayroll';

export function useGlobalPayrollDashboard() {
  return useQuery({
    queryKey: globalPayrollKeys.dashboard(),
    queryFn: () => globalPayrollApi.getDashboard(),
  });
}

export function useGlobalPayrollOrganizationSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.organizationSummary(),
    queryFn: () => globalPayrollApi.getOrganizationSummary(),
  });
}

export function useGlobalPayrollOrganizations(params?: OrganizationListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.organizations(params),
    queryFn: () => globalPayrollApi.listOrganizations(params),
  });
}

export function useGlobalPayrollOrganization(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.organization(id ?? ''),
    queryFn: () => globalPayrollApi.getOrganization(id!),
    enabled: Boolean(id),
  });
}

export function useGlobalPayrollLegalEntities(params?: LegalEntityListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.legalEntities(params),
    queryFn: () => globalPayrollApi.listLegalEntities(params),
  });
}

export function useGlobalPayrollLegalEntity(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.legalEntity(id ?? ''),
    queryFn: () => globalPayrollApi.getLegalEntity(id!),
    enabled: Boolean(id),
  });
}

export function useGlobalPayrollCountries() {
  return useQuery({
    queryKey: globalPayrollKeys.countries(),
    queryFn: () => globalPayrollApi.listCountries(),
  });
}

export function useSaveGlobalPayrollLegalEntity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollLegalEntity) =>
      payload.id
        ? globalPayrollApi.updateLegalEntity(payload.id, payload)
        : globalPayrollApi.createLegalEntity(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSaveGlobalPayrollOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollOrganization) =>
      payload.id
        ? globalPayrollApi.updateOrganization(payload.id, payload)
        : globalPayrollApi.createOrganization(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollCountryPackSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.countryPackSummary(),
    queryFn: () => globalPayrollApi.getCountryPackSummary(),
  });
}

export function useGlobalPayrollCountryPacks(params?: CountryPackListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.countryPacks(params),
    queryFn: () => globalPayrollApi.listCountryPacks(params),
  });
}

export function useGlobalPayrollCountryPack(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.countryPack(id ?? ''),
    queryFn: () => globalPayrollApi.getCountryPack(id!),
    enabled: Boolean(id),
  });
}

export function useSaveGlobalPayrollCountryPack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollCountryPack) =>
      payload.id
        ? globalPayrollApi.updateCountryPack(payload.id, payload)
        : globalPayrollApi.createCountryPack(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCountryPackLifecycle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      payload,
    }: {
      id: string;
      action: 'validate' | 'approve' | 'publish';
      payload?: CountryPackLifecycleAction;
    }) => {
      if (action === 'validate') return globalPayrollApi.validateCountryPack(id, payload);
      if (action === 'approve') return globalPayrollApi.approveCountryPack(id, payload);
      return globalPayrollApi.publishCountryPack(id, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCreateCountryPackVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateCountryPackVersion }) =>
      globalPayrollApi.createCountryPackVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useAssignCountryPack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AssignCountryPack }) =>
      globalPayrollApi.assignCountryPack(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCountryPackEmployeeFieldSchema(packId: string | null, versionId?: string) {
  return useQuery({
    queryKey: [...globalPayrollKeys.countryPack(packId ?? ''), 'employee-field-schema', versionId ?? ''],
    queryFn: () => globalPayrollApi.getCountryPackEmployeeFieldSchema(packId!, versionId),
    enabled: Boolean(packId),
  });
}

export function useSaveCountryPackEmployeeFieldSchema() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      packId,
      payload,
    }: {
      packId: string;
      payload: SaveCountryPackEmployeeFieldSchema;
    }) => globalPayrollApi.saveCountryPackEmployeeFieldSchema(packId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollTemplateSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.templateSummary(),
    queryFn: () => globalPayrollApi.getTemplateSummary(),
  });
}

export function useGlobalPayrollTemplates(params?: TemplateListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.templates(params),
    queryFn: () => globalPayrollApi.listTemplates(params),
  });
}

export function useGlobalPayrollTemplate(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.template(id ?? ''),
    queryFn: () => globalPayrollApi.getTemplate(id!),
    enabled: Boolean(id),
  });
}

export function useSaveGlobalPayrollTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollConfigurationTemplate) =>
      payload.id
        ? globalPayrollApi.updateTemplate(payload.id, payload)
        : globalPayrollApi.createTemplate(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDuplicateTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.duplicateTemplate(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useTemplateLifecycle() {
  const queryClient = useQueryClient();
  return useMutation<
    GlobalPayrollTemplateDetail | GlobalPayrollTemplateValidation,
    Error,
    {
      id: string;
      action: 'validate' | 'approve' | 'publish' | 'archive';
      payload?: TemplateLifecycleAction;
    }
  >({
    mutationFn: ({
      id,
      action,
      payload,
    }: {
      id: string;
      action: 'validate' | 'approve' | 'publish' | 'archive';
      payload?: TemplateLifecycleAction;
    }) => {
      if (action === 'validate') return globalPayrollApi.validateTemplate(id, payload);
      if (action === 'approve') return globalPayrollApi.approveTemplate(id, payload);
      if (action === 'publish') return globalPayrollApi.publishTemplate(id, payload);
      return globalPayrollApi.archiveTemplate(id, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCreateTemplateVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateTemplateVersion }) =>
      globalPayrollApi.createTemplateVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSaveTemplateConfiguration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SaveTemplateConfiguration }) =>
      globalPayrollApi.saveTemplateConfiguration(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useAssignTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AssignTemplate }) =>
      globalPayrollApi.assignTemplate(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollConfigurationProfileSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.configurationProfileSummary(),
    queryFn: () => globalPayrollApi.getConfigurationProfileSummary(),
  });
}

export function useGlobalPayrollConfigurationProfiles(params?: ConfigurationProfileListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.configurationProfiles(params),
    queryFn: () => globalPayrollApi.listConfigurationProfiles(params),
  });
}

export function useGlobalPayrollConfigurationProfile(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.configurationProfile(id ?? ''),
    queryFn: () => globalPayrollApi.getConfigurationProfile(id!),
    enabled: Boolean(id),
  });
}

export function useResolveConfigurationProfile() {
  return useMutation({
    mutationFn: (payload: ResolveGlobalPayrollConfigurationProfile) =>
      globalPayrollApi.resolveConfigurationProfile(payload),
  });
}

export function useSaveConfigurationProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollConfigurationProfile) =>
      payload.id
        ? globalPayrollApi.updateConfigurationProfile(payload.id, payload)
        : globalPayrollApi.createConfigurationProfile(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useConfigurationProfileLifecycle() {
  const queryClient = useQueryClient();
  return useMutation<
    GlobalPayrollConfigurationProfileDetail | GlobalPayrollConfigurationProfileValidation,
    Error,
    {
      id: string;
      action: 'validate' | 'publish';
      payload?: ConfigurationProfileLifecycleAction;
    }
  >({
    mutationFn: ({
      id,
      action,
      payload,
    }: {
      id: string;
      action: 'validate' | 'publish';
      payload?: ConfigurationProfileLifecycleAction;
    }) => {
      if (action === 'validate') return globalPayrollApi.validateConfigurationProfile(id, payload);
      return globalPayrollApi.publishConfigurationProfile(id, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollComponentSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.componentSummary(),
    queryFn: () => globalPayrollApi.getComponentSummary(),
    refetchOnMount: 'always',
    retry: 2,
  });
}

export function useGlobalPayrollComponents(
  params?: ComponentListParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: globalPayrollKeys.components(params),
    queryFn: () => globalPayrollApi.listComponents(params),
    enabled: options?.enabled ?? true,
    refetchOnMount: 'always',
    retry: 2,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useGlobalPayrollComponent(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.component(id ?? ''),
    queryFn: () => globalPayrollApi.getComponent(id!),
    enabled: Boolean(id),
  });
}

export function useSaveGlobalPayrollComponent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollComponent) =>
      payload.id
        ? globalPayrollApi.updateComponent(payload.id, payload)
        : globalPayrollApi.createComponent(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSeedUaeComponents() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => globalPayrollApi.seedUaeComponents(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSeedUaeFormulas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => globalPayrollApi.seedUaeFormulas(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDuplicateComponent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.duplicateComponent(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useActivateComponent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.activateComponent(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDeactivateComponent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.deactivateComponent(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCreateComponentVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateComponentVersion }) =>
      globalPayrollApi.createComponentVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollFormulas(params?: FormulaListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.formulas(params),
    queryFn: () => globalPayrollApi.listFormulas(params),
  });
}

export function useGlobalPayrollFormula(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.formula(id ?? ''),
    queryFn: () => globalPayrollApi.getFormula(id!),
    enabled: Boolean(id),
  });
}

export function useFormulaVariables(countryCode?: string) {
  return useQuery({
    queryKey: globalPayrollKeys.formulaVariables(countryCode),
    queryFn: () => globalPayrollApi.listFormulaVariables(countryCode),
  });
}

export function useFormulaFunctions() {
  return useQuery({
    queryKey: globalPayrollKeys.formulaFunctions(),
    queryFn: () => globalPayrollApi.listFormulaFunctions(),
  });
}

export function useSaveGlobalPayrollFormula() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollFormula) =>
      payload.id
        ? globalPayrollApi.updateFormula(payload.id, payload)
        : globalPayrollApi.createFormula(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidateFormula() {
  return useMutation({
    mutationFn: (payload: ValidateFormulaPayload) => globalPayrollApi.validateFormula(payload),
  });
}

export function usePublishFormula() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.publishFormula(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useTestRunFormula() {
  return useMutation({
    mutationFn: (payload: FormulaTestRunPayload) => globalPayrollApi.testRunFormula(payload),
  });
}

export function useCreateFormulaVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateFormulaVersion }) =>
      globalPayrollApi.createFormulaVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollEmployeePayrollSetups(params?: EmployeePayrollSetupListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.employeePayrollSetups(params),
    queryFn: () => globalPayrollApi.listEmployeePayrollSetups(params),
  });
}

export function useGlobalPayrollEmployeePayrollSetup(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.employeePayrollSetup(id ?? ''),
    queryFn: () => globalPayrollApi.getEmployeePayrollSetup(id!),
    enabled: Boolean(id),
  });
}

export function useEmployeePayrollSetupEmployees(params?: {
  search?: string;
  legalEntityId?: string;
  organizationId?: string;
}) {
  return useQuery({
    queryKey: globalPayrollKeys.employeePayrollSetupEmployees(params),
    queryFn: () => globalPayrollApi.listEmployeePayrollSetupEmployees(params),
    enabled: Boolean(params?.legalEntityId || params?.organizationId || params?.search != null || !params),
  });
}

export function useSaveEmployeePayrollSetup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollEmployeePayrollSetup) =>
      payload.id
        ? globalPayrollApi.updateEmployeePayrollSetup(payload.id, payload)
        : globalPayrollApi.createEmployeePayrollSetup(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useBulkAssignEmployeePayrollSetup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkAssignEmployeePayrollSetup) =>
      globalPayrollApi.bulkAssignEmployeePayrollSetup(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useReviseEmployeePayrollSetup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReviseEmployeePayrollSetup }) =>
      globalPayrollApi.reviseEmployeePayrollSetup(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidateEmployeePayrollSetup() {
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.validateEmployeePayrollSetup(id),
  });
}

export function useTimeMastersMapping(legalEntityId: string | null, profileId?: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.timeMastersMapping(legalEntityId ?? '', profileId ?? undefined),
    queryFn: () =>
      globalPayrollApi.getTimeMastersMappingForLegalEntity(
        legalEntityId!,
        profileId || undefined,
      ),
    enabled: Boolean(legalEntityId),
  });
}

export function useTimeMastersMappingDefaults() {
  return useQuery({
    queryKey: globalPayrollKeys.timeMastersMappingDefaults(),
    queryFn: () => globalPayrollApi.getTimeMastersMappingDefaults(),
  });
}

export function useSaveTimeMastersMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollTimeMastersMapping) =>
      globalPayrollApi.saveTimeMastersMapping(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

// ── Phase 7: Statutory Rules ───────────────────────────────────────────────

export function useGlobalPayrollStatutoryRuleSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.statutoryRuleSummary(),
    queryFn: () => globalPayrollApi.getStatutoryRuleSummary(),
  });
}

export function useGlobalPayrollStatutoryRules(params?: StatutoryRuleListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.statutoryRules(params),
    queryFn: () => globalPayrollApi.listStatutoryRules(params),
  });
}

export function useGlobalPayrollStatutoryRule(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.statutoryRule(id ?? ''),
    queryFn: () => globalPayrollApi.getStatutoryRule(id!),
    enabled: Boolean(id),
  });
}

export function useSaveGlobalPayrollStatutoryRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollStatutoryRule) =>
      payload.id
        ? globalPayrollApi.updateStatutoryRule(payload.id, payload)
        : globalPayrollApi.createStatutoryRule(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePublishStatutoryRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.publishStatutoryRule(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidateStatutoryRule() {
  return useMutation({
    mutationFn: (payload: ValidateStatutoryRulePayload) =>
      globalPayrollApi.validateStatutoryRule(payload),
  });
}

export function useSimulateStatutoryRule() {
  return useMutation({
    mutationFn: (payload: SimulateStatutoryRulePayload) =>
      globalPayrollApi.simulateStatutoryRule(payload),
  });
}

export function useCreateStatutoryRuleVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateStatutoryRuleVersion }) =>
      globalPayrollApi.createStatutoryRuleVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

// ── Phase 8: Payroll Policies ──────────────────────────────────────────────

export function useGlobalPayrollPolicySummary() {
  return useQuery({
    queryKey: globalPayrollKeys.payrollPolicySummary(),
    queryFn: () => globalPayrollApi.getPayrollPolicySummary(),
  });
}

export function useGlobalPayrollPayrollPolicies(params?: PayrollPolicyListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.payrollPolicies(params),
    queryFn: () => globalPayrollApi.listPayrollPolicies(params),
  });
}

export function useGlobalPayrollPayrollPolicy(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.payrollPolicy(id ?? ''),
    queryFn: () => globalPayrollApi.getPayrollPolicy(id!),
    enabled: Boolean(id),
  });
}

export function useSaveGlobalPayrollPayrollPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollPolicy) =>
      payload.id
        ? globalPayrollApi.updatePayrollPolicy(payload.id, payload)
        : globalPayrollApi.createPayrollPolicy(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePublishPayrollPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.publishPayrollPolicy(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidatePayrollPolicy() {
  return useMutation({
    mutationFn: (payload: ValidatePayrollPolicyPayload) =>
      globalPayrollApi.validatePayrollPolicy(payload),
  });
}

export function useCreatePayrollPolicyVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreatePayrollPolicyVersion }) =>
      globalPayrollApi.createPayrollPolicyVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

// ── Phase 9: Salary Structures ─────────────────────────────────────────────

export function useGlobalPayrollSalaryStructureSummary() {
  return useQuery({
    queryKey: globalPayrollKeys.salaryStructureSummary(),
    queryFn: () => globalPayrollApi.getSalaryStructureSummary(),
  });
}

export function useGlobalPayrollSalaryStructures(params?: SalaryStructureListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.salaryStructures(params),
    queryFn: () => globalPayrollApi.listSalaryStructures(params),
  });
}

export function useGlobalPayrollSalaryStructure(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.salaryStructure(id ?? ''),
    queryFn: () => globalPayrollApi.getSalaryStructure(id!),
    enabled: Boolean(id),
  });
}

async function invalidateSalaryStructureQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  structureId?: string,
) {
  // Avoid invalidating globalPayrollKeys.all — that refetches every GP query and
  // fights publish/save on Remote UAT (detail GET was 90s+).
  const tasks: Array<Promise<unknown>> = [
    queryClient.invalidateQueries({ queryKey: globalPayrollKeys.salaryStructureSummary() }),
    queryClient.invalidateQueries({ queryKey: [...globalPayrollKeys.all, 'salary-structures'] }),
  ];
  if (structureId) {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: globalPayrollKeys.salaryStructure(structureId),
      }),
    );
  }
  await Promise.all(tasks);
}

export function useSaveGlobalPayrollSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollSalaryStructure) =>
      payload.id
        ? globalPayrollApi.updateSalaryStructure(payload.id, payload)
        : globalPayrollApi.createSalaryStructure(payload),
    onSuccess: async (data) => {
      queryClient.setQueryData(globalPayrollKeys.salaryStructure(data.id), data);
      await invalidateSalaryStructureQueries(queryClient, data.id);
    },
  });
}

export function usePublishSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.publishSalaryStructure(id),
    onSuccess: async (data) => {
      queryClient.setQueryData(globalPayrollKeys.salaryStructure(data.id), data);
      await invalidateSalaryStructureQueries(queryClient, data.id);
    },
  });
}

export function useValidateSalaryStructure() {
  return useMutation({
    mutationFn: (payload: ValidateSalaryStructurePayload) =>
      globalPayrollApi.validateSalaryStructure(payload),
  });
}

export function useSimulateSalaryStructure() {
  return useMutation({
    mutationFn: (payload: SimulateSalaryStructurePayload) =>
      globalPayrollApi.simulateSalaryStructure(payload),
  });
}

export function useCreateSalaryStructureVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateSalaryStructureVersion }) =>
      globalPayrollApi.createSalaryStructureVersion(id, payload),
    onSuccess: async (_data, variables) => {
      await invalidateSalaryStructureQueries(queryClient, variables.id);
    },
  });
}

export function useRetireSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.retireSalaryStructure(id),
    onSuccess: async (data) => {
      queryClient.setQueryData(globalPayrollKeys.salaryStructure(data.id), data);
      await invalidateSalaryStructureQueries(queryClient, data.id);
    },
  });
}

export function useSeedUaeSalaryStructures() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => globalPayrollApi.seedUaeSalaryStructures(),
    onSuccess: async () => {
      await invalidateSalaryStructureQueries(queryClient);
    },
  });
}

// ── Phase 13: Calculation Settings ─────────────────────────────────────────

export function useCalculationSettingsByProfile(configurationProfileId: string | null) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'calculation-settings-by-profile', configurationProfileId ?? ''],
    queryFn: () => globalPayrollApi.getCalculationSettingsByProfile(configurationProfileId!),
    enabled: Boolean(configurationProfileId),
  });
}

export function useSaveCalculationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollCalculationSettings) =>
      globalPayrollApi.saveCalculationSettings(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCreateCalculationSettingsVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateCalculationSettingsVersion }) =>
      globalPayrollApi.createCalculationSettingsVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidateCalculationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: CalculationSettingsLifecycleAction;
    }) => globalPayrollApi.validateCalculationSettings(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePublishCalculationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: CalculationSettingsLifecycleAction;
    }) => globalPayrollApi.publishCalculationSettings(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSimulateCalculationSettings() {
  return useMutation({
    mutationFn: (payload: SimulateCalculationSettings) =>
      globalPayrollApi.simulateCalculationSettings(payload),
  });
}

// ── Payslip Template Designer ──────────────────────────────────────────────

export function useGlobalPayrollPayslipTemplates(params?: PayslipTemplateListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.payslipTemplates(params),
    queryFn: () => globalPayrollApi.listPayslipTemplates(params),
    placeholderData: keepPreviousData,
  });
}

export function useGlobalPayrollPayslipTemplate(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.payslipTemplate(id ?? ''),
    queryFn: () => globalPayrollApi.getPayslipTemplate(id!),
    enabled: Boolean(id),
  });
}

export function usePayslipTemplateBindings(
  configurationProfileId?: string | null,
  countryCode?: string | null,
) {
  return useQuery({
    queryKey: globalPayrollKeys.payslipTemplateBindings(
      configurationProfileId ?? undefined,
      countryCode ?? undefined,
    ),
    queryFn: () =>
      globalPayrollApi.getPayslipTemplateBindings(
        configurationProfileId ?? undefined,
        countryCode ?? undefined,
      ),
  });
}

export function useCreatePayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveGlobalPayrollPayslipTemplate) =>
      globalPayrollApi.createPayslipTemplate(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useSavePayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SaveGlobalPayrollPayslipTemplate }) =>
      globalPayrollApi.savePayslipTemplate(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDuplicatePayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.duplicatePayslipTemplate(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCreatePayslipTemplateVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreatePayslipTemplateVersion }) =>
      globalPayrollApi.createPayslipTemplateVersion(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useValidatePayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: PayslipTemplateLifecycleAction;
    }) => globalPayrollApi.validatePayslipTemplate(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePublishPayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: PayslipTemplateLifecycleAction;
    }) => globalPayrollApi.publishPayslipTemplate(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDeactivatePayslipTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: PayslipTemplateLifecycleAction;
    }) => globalPayrollApi.deactivatePayslipTemplate(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePreviewPayslipTemplate() {
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PreviewPayslipTemplate }) =>
      globalPayrollApi.previewPayslipTemplate(id, payload),
  });
}

// ── Phase 12: Calculation Engine ───────────────────────────────────────────

export function useCalculationEngineVersion() {
  return useQuery({
    queryKey: globalPayrollKeys.calculationEngineVersion(),
    queryFn: () => globalPayrollApi.getCalculationEngineVersion(),
  });
}

export function usePreviewCalculation() {
  return useMutation({
    mutationFn: (payload: GlobalPayrollCalculationRequest) =>
      globalPayrollApi.previewCalculation(payload),
  });
}

export function useExecuteCalculation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: GlobalPayrollCalculationRequest) =>
      globalPayrollApi.executeCalculation(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useCalculationResult(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.calculationResult(id ?? ''),
    queryFn: () => globalPayrollApi.getCalculationResult(id!),
    enabled: Boolean(id),
  });
}

// ── Phases 13–15: Run Desk, Payslips, Reports & Audit ──────────────────────

export function useGlobalPayrollRuns(params?: PayrollRunListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.runs(params),
    queryFn: () => globalPayrollApi.listPayrollRuns(params),
  });
}

export function useGlobalPayrollRunSummary(legalEntityId?: string | null) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'run-summary', legalEntityId ?? ''],
    queryFn: () => globalPayrollApi.getPayrollRunSummary(legalEntityId ?? undefined),
    retry: false,
  });
}

export function useEligibleRunEmployees(
  params: {
    legalEntityId: string;
    profileId?: string;
    payrollGroup?: string;
    search?: string;
  } | null,
) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'run-eligible-employees', params ?? {}],
    queryFn: () => globalPayrollApi.listEligibleRunEmployees(params!),
    enabled: Boolean(params?.legalEntityId),
    retry: false,
  });
}

export function useEmployeePayrollSetupSummary(params?: {
  legalEntityId?: string;
  organizationId?: string;
}) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'employee-payroll-setup-summary', params ?? {}],
    queryFn: () => globalPayrollApi.getEmployeePayrollSetupSummary(params),
    retry: false,
  });
}

export function usePayrollRunExceptions(runId: string | null) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'run-exceptions', runId ?? ''],
    queryFn: () => globalPayrollApi.getPayrollRunExceptions(runId!),
    enabled: Boolean(runId),
    retry: false,
  });
}

export function usePayrollRunPreChecklist(runId: string | null) {
  return useQuery({
    queryKey: [...globalPayrollKeys.all, 'run-pre-checklist', runId ?? ''],
    queryFn: () => globalPayrollApi.getPayrollRunPreChecklist(runId!),
    enabled: Boolean(runId),
    retry: false,
  });
}

export function useGlobalPayrollRun(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.run(id ?? ''),
    queryFn: () => globalPayrollApi.getPayrollRun(id!),
    enabled: Boolean(id),
  });
}

export function useCreatePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGlobalPayrollRun) => globalPayrollApi.createPayrollRun(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useUpdatePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        name?: string;
        payrollGroup?: string;
        periodStart?: string;
        periodEnd?: string;
        payDate?: string;
        frequency?: string;
      };
    }) => globalPayrollApi.updatePayrollRun(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useDeletePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.deletePayrollRun(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useUpdatePayrollRunLine() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      runId,
      lineId,
      payload,
    }: {
      runId: string;
      lineId: string;
      payload: {
        gross?: number;
        deductions?: number;
        net?: number;
        status?: string;
        remarks?: string | null;
      };
    }) => globalPayrollApi.updatePayrollRunLine(runId, lineId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePayrollRunLifecycle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
      allowControlledAdjustment,
      revisionReason,
    }: {
      id: string;
      action:
        | 'fetch-attendance'
        | 'refresh-attendance'
        | 'approve-attendance'
        | 'calculate'
        | 'verify-hr'
        | 'approve-finance'
        | 'lock'
        | 'release'
        | 'reprocess'
        | 'send-back'
        | 'controlled-adjustment';
      allowControlledAdjustment?: boolean;
      revisionReason?: string;
    }) => {
      switch (action) {
        case 'fetch-attendance':
          return globalPayrollApi.fetchRunAttendance(id);
        case 'refresh-attendance':
          return globalPayrollApi.refreshRunAttendance(id, revisionReason);
        case 'approve-attendance':
          return globalPayrollApi.approveRunAttendance(id);
        case 'calculate':
          return globalPayrollApi.calculatePayrollRun(id);
        case 'verify-hr':
          return globalPayrollApi.verifyPayrollRunHr(id);
        case 'approve-finance':
          return globalPayrollApi.approvePayrollRunFinance(id);
        case 'lock':
          return globalPayrollApi.lockPayrollRun(id);
        case 'release':
          return globalPayrollApi.releasePayrollRun(id);
        case 'reprocess':
          return globalPayrollApi.reprocessPayrollRun(id);
        case 'send-back':
          return globalPayrollApi.sendBackPayrollRun(id);
        case 'controlled-adjustment':
          return globalPayrollApi.setPayrollRunControlledAdjustment(
            id,
            Boolean(allowControlledAdjustment),
          );
        default:
          throw new Error(`Unknown run action: ${action}`);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useGlobalPayrollPayslips(params?: PayslipListParams) {
  return useQuery({
    queryKey: globalPayrollKeys.payslips(params),
    queryFn: () => globalPayrollApi.listPayslips(params),
  });
}

export function useGlobalPayrollPayslip(id: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.payslip(id ?? ''),
    queryFn: () => globalPayrollApi.getPayslip(id!),
    enabled: Boolean(id),
  });
}

export function useGeneratePayslips() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: GenerateGlobalPayrollPayslips) =>
      globalPayrollApi.generatePayslips(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useReleasePayslip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => globalPayrollApi.releasePayslip(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function useReleaseRunPayslips() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (runId: string) => globalPayrollApi.releaseRunPayslips(runId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePayrollRegister(runId: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.reportRegister(runId ?? ''),
    queryFn: () => globalPayrollApi.getPayrollRegister(runId!),
    enabled: Boolean(runId),
  });
}

export function usePayrollVariance(runId: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.reportVariance(runId ?? ''),
    queryFn: () => globalPayrollApi.getPayrollVariance(runId!),
    enabled: Boolean(runId),
  });
}

export function usePayrollAuditTrail(runId?: string | null) {
  return useQuery({
    queryKey: globalPayrollKeys.reportAudit(runId ?? undefined),
    queryFn: () => globalPayrollApi.getPayrollAuditTrail(runId || undefined),
  });
}

export function useCalculationTraces(params?: CalculationTraceParams) {
  return useQuery({
    queryKey: globalPayrollKeys.reportTraces(params),
    queryFn: () => globalPayrollApi.getCalculationTraces(params),
  });
}

export function useGlobalPayrollDemoPackages() {
  return useQuery({
    queryKey: globalPayrollKeys.demoPackages(),
    queryFn: () => globalPayrollApi.listDemoPackages(),
  });
}

export function useDemoPackageInstallations() {
  return useQuery({
    queryKey: globalPayrollKeys.demoPackageInstallations(),
    queryFn: () => globalPayrollApi.listDemoPackageInstallations(),
  });
}

export function usePreviewDemoPackage() {
  return useMutation({
    mutationFn: (payload: import('@/services/hrms/globalPayroll').DemoPackagePreviewRequest) =>
      globalPayrollApi.previewDemoPackage(payload),
  });
}

export function useInstallDemoPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: import('@/services/hrms/globalPayroll').DemoPackageInstallRequest) =>
      globalPayrollApi.installDemoPackage(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePreviewIndiaConfigurationMapping() {
  return useMutation({
    mutationFn: () => globalPayrollApi.previewIndiaConfigurationMapping(),
  });
}

export function useApplyIndiaConfigurationMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload?: import('@/services/hrms/globalPayroll').IndiaConfigurationMapRequest) =>
      globalPayrollApi.applyIndiaConfigurationMapping(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}

export function usePreviewUaeConfigurationMapping() {
  return useMutation({
    mutationFn: () => globalPayrollApi.previewUaeConfigurationMapping(),
  });
}

export function useApplyUaeConfigurationMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload?: import('@/services/hrms/globalPayroll').UaeConfigurationMapRequest) =>
      globalPayrollApi.applyUaeConfigurationMapping(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: globalPayrollKeys.all });
    },
  });
}
