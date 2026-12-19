import { MODULE_REGISTRY } from '@/config/moduleRegistry';
import { MODULE_KEY_PATTERN } from '@/modules/customization/constants/addOns.constants';
import { CUSTOMIZATION_ENDPOINTS } from '@/modules/customization/constants/customization.constants';
import type {
  AddOn,
  CustomModule,
  CustomModuleStatusPayload,
  NewCustomModulePayload,
  ToggleAddOnPayload,
} from '@/modules/customization/types/addOns.types';
import type {
  BrandingVersion,
  PublishBrandingPayload,
} from '@/modules/customization/types/branding.types';
import type { SaveWorkflowPayload, Workflow } from '@/modules/customization/types/workflows.types';
import {
  brandingChanges,
  normalizeHex,
  summarizeChanges,
} from '@/modules/customization/utils/branding';
import { sameSteps, validateWorkflow } from '@/modules/customization/utils/workflows';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createAddOns,
  createBrandingHistory,
  createCustomFieldSummary,
  createCustomModules,
  createWorkflows,
  defaultBrandingSettings,
} from '../data/customization';
import { rosterEmployees } from '../data/shifts';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let brandingHistory: BrandingVersion[] = createBrandingHistory();
const brandingDefaults = defaultBrandingSettings();
let addOns: AddOn[] = createAddOns();
let customModules: CustomModule[] = createCustomModules();
const customFields = createCustomFieldSummary();
let workflows: Workflow[] = createWorkflows();

function invalid(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

function conflict(message: string): never {
  throw new MockHttpError(409, { code: 'CONFLICT', message });
}

function notFound(what: string): never {
  throw new MockHttpError(404, { code: 'NOT_FOUND', message: `${what} not found` });
}

function currentBranding(): BrandingVersion {
  return brandingHistory[0] ?? notFound('Branding');
}

function findAddOn(id: string | undefined): AddOn {
  return addOns.find((item) => item.id === id) ?? notFound('Add-on');
}

function findWorkflow(id: string | undefined): Workflow {
  return workflows.find((item) => item.id === id) ?? notFound('Workflow');
}

function replaceAddOn(updated: AddOn): AddOn {
  addOns = addOns.map((item) => (item.id === updated.id ? updated : item));
  return updated;
}

function replaceWorkflow(updated: Workflow): Workflow {
  workflows = workflows.map((item) => (item.id === updated.id ? updated : item));
  return updated;
}

/** "0.4" is first published as "1.0"; later publishes bump the minor number. */
function publishedVersion(version: string): string {
  const [major = 0, minor = 0] = version.split('.').map(Number);
  return major === 0 ? '1.0' : `${major}.${minor + 1}`;
}

export const customizationHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: CUSTOMIZATION_ENDPOINTS.branding,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING);
      return { data: { history: brandingHistory, defaults: brandingDefaults } };
    },
  },
  {
    method: 'POST',
    path: CUSTOMIZATION_ENDPOINTS.brandingVersions,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING);
      const { settings } = request.body as PublishBrandingPayload;
      const primaryColor = normalizeHex(settings.primaryColor);
      if (!primaryColor) invalid('primaryColor', 'Enter a 6-digit hex colour');
      const current = currentBranding();
      const next = { ...settings, primaryColor };
      const changes = brandingChanges(current.settings, next);
      if (changes.length === 0) conflict('Nothing has changed since the live version');
      const version: BrandingVersion = {
        id: `branding-${Date.now()}`,
        version: current.version + 1,
        summary: summarizeChanges(changes),
        publishedBy: user.fullName,
        publishedByAvatarUrl: user.avatarUrl,
        publishedAt: new Date().toISOString(),
        settings: next,
      };
      brandingHistory = [version, ...brandingHistory];
      return { status: 201, data: version };
    },
  },
  {
    method: 'POST',
    path: CUSTOMIZATION_ENDPOINTS.brandingRestore(':versionId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING);
      const source =
        brandingHistory.find((item) => item.id === request.params.versionId) ??
        notFound('Branding version');
      const current = currentBranding();
      if (source.id === current.id) conflict('That version is already live');
      const version: BrandingVersion = {
        id: `branding-${Date.now()}`,
        version: current.version + 1,
        summary: `Restored v${source.version}`,
        publishedBy: user.fullName,
        publishedByAvatarUrl: user.avatarUrl,
        publishedAt: new Date().toISOString(),
        settings: source.settings,
      };
      brandingHistory = [version, ...brandingHistory];
      return { status: 201, data: version };
    },
  },
  {
    method: 'GET',
    path: CUSTOMIZATION_ENDPOINTS.addOns,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      return {
        data: {
          addOns,
          customModules,
          customFields,
          billableEmployees: rosterEmployees().length,
        },
      };
    },
  },
  {
    method: 'POST',
    path: CUSTOMIZATION_ENDPOINTS.addOnInstall(':addOnId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      const addOn = findAddOn(request.params.addOnId);
      if (addOn.installed) conflict(`${addOn.name} is already installed`);
      const updated = replaceAddOn({
        ...addOn,
        installed: true,
        enabled: true,
        installedAt: new Date().toISOString(),
        installedBy: user.fullName,
      });
      return { status: 201, data: updated };
    },
  },
  {
    method: 'DELETE',
    path: CUSTOMIZATION_ENDPOINTS.addOnInstall(':addOnId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      const addOn = findAddOn(request.params.addOnId);
      if (!addOn.installed) conflict(`${addOn.name} is not installed`);
      const updated = replaceAddOn({
        ...addOn,
        installed: false,
        enabled: false,
        installedAt: undefined,
        installedBy: undefined,
      });
      return { data: updated };
    },
  },
  {
    method: 'PATCH',
    path: CUSTOMIZATION_ENDPOINTS.addOn(':addOnId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      const addOn = findAddOn(request.params.addOnId);
      if (!addOn.installed) conflict(`Install ${addOn.name} before switching it on`);
      const { enabled } = request.body as ToggleAddOnPayload;
      return { data: replaceAddOn({ ...addOn, enabled }) };
    },
  },
  {
    method: 'POST',
    path: CUSTOMIZATION_ENDPOINTS.customModules,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      const payload = request.body as NewCustomModulePayload;
      const key = payload.key.trim();
      if (!MODULE_KEY_PATTERN.test(key)) {
        invalid('key', 'Use lowercase letters, numbers and single hyphens');
      }
      const builtIn = MODULE_REGISTRY.find((module) => module.key === key);
      if (builtIn) invalid('key', `Reserved by the built-in ${builtIn.name} module`);
      const existing = customModules.find((module) => module.key === key);
      if (existing) invalid('key', `Already used by ${existing.name}`);
      const module: CustomModule = {
        id: `custom-module-${Date.now()}`,
        name: payload.name.trim(),
        key,
        icon: payload.icon,
        description: payload.description.trim(),
        version: '0.1',
        status: 'DRAFT',
        owner: user.fullName,
        ownerAvatarUrl: user.avatarUrl,
        records: 0,
        updatedAt: new Date().toISOString(),
      };
      customModules = [module, ...customModules];
      return { status: 201, data: module };
    },
  },
  {
    method: 'PATCH',
    path: CUSTOMIZATION_ENDPOINTS.customModule(':moduleId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS);
      const module =
        customModules.find((item) => item.id === request.params.moduleId) ??
        notFound('Custom module');
      const { status } = request.body as CustomModuleStatusPayload;
      if (status === module.status) conflict(`${module.name} is already in that state`);
      const updated: CustomModule = {
        ...module,
        status,
        version: status === 'PUBLISHED' ? publishedVersion(module.version) : module.version,
        updatedAt: new Date().toISOString(),
      };
      customModules = customModules.map((item) => (item.id === module.id ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'GET',
    path: CUSTOMIZATION_ENDPOINTS.workflows,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS);
      return { data: workflows };
    },
  },
  {
    method: 'PUT',
    path: CUSTOMIZATION_ENDPOINTS.workflowDraft(':workflowId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS);
      const workflow = findWorkflow(request.params.workflowId);
      const { steps } = request.body as SaveWorkflowPayload;
      const stamp = { updatedAt: new Date().toISOString(), updatedBy: user.fullName };
      const updated: Workflow =
        workflow.status === 'DRAFT'
          ? { ...workflow, ...stamp, steps }
          : {
              ...workflow,
              ...stamp,
              draftSteps: sameSteps(steps, workflow.steps) ? undefined : steps,
            };
      return { data: replaceWorkflow(updated) };
    },
  },
  {
    method: 'POST',
    path: CUSTOMIZATION_ENDPOINTS.workflowPublish(':workflowId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS);
      const workflow = findWorkflow(request.params.workflowId);
      const { steps } = request.body as SaveWorkflowPayload;
      const [issue] = validateWorkflow(steps);
      if (issue) {
        throw new MockHttpError(422, { code: 'VALIDATION', message: issue.message });
      }
      if (workflow.status === 'ACTIVE' && sameSteps(steps, workflow.steps)) {
        conflict(`v${workflow.version} already has these steps`);
      }
      const updated = replaceWorkflow({
        ...workflow,
        status: 'ACTIVE',
        version: workflow.version + 1,
        steps,
        draftSteps: undefined,
        updatedAt: new Date().toISOString(),
        updatedBy: user.fullName,
      });
      return { status: 201, data: updated };
    },
  },
];
