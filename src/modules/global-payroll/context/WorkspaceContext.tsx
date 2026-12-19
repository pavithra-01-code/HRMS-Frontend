import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router';

import {
  DEFAULT_WORKSPACE_MODULE,
  type WorkspaceModuleKey,
  WORKSPACE_MODULE_GROUPS,
} from '../constants/globalPayroll.constants';

export type WorkspaceContextState = {
  module: WorkspaceModuleKey;
  countryPackId: string;
  organizationId: string;
  legalEntityId: string;
  templateId: string;
  templateVersionId: string;
  profileId: string;
  /** Optional deep-link into Formula Builder for a Global Component code. */
  componentCode: string;
  /** Optional deep-link into Formula Builder for a Statutory Rule code. */
  statutoryRuleCode: string;
  setModule: (module: WorkspaceModuleKey) => void;
  setCountryPackId: (id: string) => void;
  setOrganizationId: (id: string) => void;
  setLegalEntityId: (id: string) => void;
  setTemplateId: (id: string) => void;
  setTemplateVersionId: (id: string) => void;
  setProfileId: (id: string) => void;
  setComponentCode: (code: string | null) => void;
  setStatutoryRuleCode: (code: string | null) => void;
  openFormulaBuilderForComponent: (componentCode: string) => void;
  openFormulaBuilderForStatutoryRule: (ruleCode: string) => void;
  patchParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
};


const WorkspaceContext = createContext<WorkspaceContextState | null>(null);

const MODULE_KEYS = new Set(
  WORKSPACE_MODULE_GROUPS.flatMap((g) => g.modules.map((m) => m.key as string)),
);

function readModule(value: string | null): WorkspaceModuleKey {
  if (value && MODULE_KEYS.has(value)) {
    return value as WorkspaceModuleKey;
  }
  return DEFAULT_WORKSPACE_MODULE;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();

  const patchParams = useCallback(
    (patch: Record<string, string | null | undefined>, replace = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (!value) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  const value = useMemo<WorkspaceContextState>(
    () => ({
      module: readModule(params.get('module')),
      countryPackId: params.get('countryPackId') ?? '',
      organizationId: params.get('organizationId') ?? '',
      legalEntityId: params.get('legalEntityId') ?? '',
      templateId: params.get('templateId') ?? '',
      templateVersionId: params.get('templateVersionId') ?? '',
      profileId: params.get('profileId') ?? '',
      componentCode: params.get('componentCode') ?? '',
      statutoryRuleCode: params.get('statutoryRuleCode') ?? '',
      // Push history for step changes so browser Back/Forward can revisit steps.
      setModule: (module) =>
        patchParams(
          {
            module,
            // Leaving formula-builder clears deep-links unless navigating into it.
            ...(module === 'formula-builder'
              ? {}
              : { componentCode: null, statutoryRuleCode: null }),
            // Leaving loan-advance-policies clears its sub-tab query parameter.
            ...(module === 'loan-advance-policies' ? {} : { tab: null }),
          },
          false,
        ),
      setCountryPackId: (id) =>
        patchParams({
          countryPackId: id || null,
          // Changing country pack clears incompatible template/profile bindings.
          templateId: null,
          templateVersionId: null,
          profileId: null,
        }),
      setOrganizationId: (id) =>
        patchParams({
          organizationId: id || null,
          legalEntityId: null,
          templateId: null,
          templateVersionId: null,
          profileId: null,
        }),
      setLegalEntityId: (id) =>
        patchParams({
          legalEntityId: id || null,
          profileId: null,
        }),
      setTemplateId: (id) =>
        patchParams({
          templateId: id || null,
          templateVersionId: null,
          profileId: null,
        }),
      setTemplateVersionId: (id) =>
        patchParams({
          templateVersionId: id || null,
          profileId: null,
        }),
      setProfileId: (id) => patchParams({ profileId: id || null }),
      setComponentCode: (code) =>
        patchParams({ componentCode: code || null, statutoryRuleCode: null }),
      setStatutoryRuleCode: (code) =>
        patchParams({ statutoryRuleCode: code || null, componentCode: null }),
      openFormulaBuilderForComponent: (componentCode) =>
        patchParams(
          {
            module: 'formula-builder',
            componentCode: componentCode.trim().toUpperCase() || null,
            statutoryRuleCode: null,
          },
          false,
        ),
      openFormulaBuilderForStatutoryRule: (ruleCode) =>
        patchParams(
          {
            module: 'formula-builder',
            statutoryRuleCode: ruleCode.trim().toUpperCase() || null,
            componentCode: null,
          },
          false,
        ),
      patchParams,
    }),
    [params, patchParams],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspaceContext() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspaceContext must be used within WorkspaceProvider');
  }
  return ctx;
}
