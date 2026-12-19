import { accessControlModule } from '@/modules/access-control/access-control.module';
import { aiAssistantModule } from '@/modules/ai-assistant/ai-assistant.module';
import { analyticsModule } from '@/modules/analytics/analytics.module';
import { approvalsModule } from '@/modules/approvals/approvals.module';
import { attendanceModule } from '@/modules/attendance/attendance.module';
import { auditModule } from '@/modules/audit/audit.module';
import { billingModule } from '@/modules/billing/billing.module';
import { communicationsModule } from '@/modules/communications/communications.module';
import { customizationModule } from '@/modules/customization/customization.module';
import { dashboardModule } from '@/modules/dashboard/dashboard.module';
import { documentsModule } from '@/modules/documents/documents.module';
import { employeeModule } from '@/modules/employee/employee.module';
import { emsModule } from '@/modules/ems/ems.module';
import { engagementModule } from '@/modules/engagement/engagement.module';
import { helpdeskModule } from '@/modules/helpdesk/helpdesk.module';
import { holidaysModule } from '@/modules/holidays/holidays.module';
import { integrationsModule } from '@/modules/integrations/integrations.module';
import { learningModule } from '@/modules/learning/learning.module';
import { leaveModule } from '@/modules/leave/leave.module';
import { loansAdvancesModule } from '@/modules/loans-advances/loans-advances.module';
import { offboardingModule } from '@/modules/offboarding/offboarding.module';
import { globalOnboardingModule } from '@/modules/global-onboarding/global-onboarding.module';
import { onboardingModule } from '@/modules/onboarding/onboarding.module';
import { organizationModule } from '@/modules/organization/organization.module';
import { globalPayrollModule } from '@/modules/global-payroll/global-payroll.module';
import { payrollModule } from '@/modules/payroll/payroll.module';
import { performanceModule } from '@/modules/performance/performance.module';
import { privacyModule } from '@/modules/privacy/privacy.module';
import { recruitmentModule } from '@/modules/recruitment/recruitment.module';
import { reportsModule } from '@/modules/reports/reports.module';
import { settingsModule } from '@/modules/settings/settings.module';
import { shiftsModule } from '@/modules/shifts/shifts.module';
import { systemModule } from '@/modules/system/system.module';
import { workplaceSettingsModule } from '@/modules/workplace-settings/workplace-settings.module';
import { hasAnyPermission, type PermissionContext } from '@/permissions/permissions';
import type { ClientConfig } from '@/types/client/client.types';

import type { ResolvedFeatureFlags } from './featureFlags';
import type { ModuleManifest } from './module.types';

/**
 * Every module of the product. Order = default navigation order.
 * Adding a module: create its folder + manifest, then add one line here.
 */
export const MODULE_REGISTRY = [
  workplaceSettingsModule,
  dashboardModule,
  approvalsModule,
  employeeModule,
  organizationModule,
  documentsModule,
  recruitmentModule,
  onboardingModule,
  globalOnboardingModule,
  offboardingModule,
  attendanceModule,
  emsModule,
  shiftsModule,
  leaveModule,
  holidaysModule,
  payrollModule,
  globalPayrollModule,
  loansAdvancesModule,
  performanceModule,
  learningModule,
  engagementModule,
  helpdeskModule,
  communicationsModule,
  reportsModule,
  billingModule,
  integrationsModule,
  customizationModule,
  accessControlModule,
  auditModule,
  privacyModule,
  aiAssistantModule,
  analyticsModule,
  systemModule,
  settingsModule,
] as const satisfies readonly ModuleManifest[];

export type ModuleKey = (typeof MODULE_REGISTRY)[number]['key'];

export const MODULE_KEYS: readonly string[] = MODULE_REGISTRY.map((module) => module.key);

export const NAV_ITEM_KEYS: readonly string[] = MODULE_REGISTRY.flatMap((module) =>
  module.navigation.map((item) => item.key),
);

export interface ModuleAvailabilityContext {
  clientConfig: ClientConfig;
  flags: ResolvedFeatureFlags;
}

export interface ActiveModuleContext extends ModuleAvailabilityContext {
  permissions: PermissionContext;
}

/** Available to the deployment: enabled for the client and its feature flag is on. */
export function isModuleAvailable(
  module: ModuleManifest,
  { clientConfig, flags }: ModuleAvailabilityContext,
): boolean {
  const enabled = clientConfig.modules[module.key]?.enabled ?? module.enabledByDefault;
  return enabled && (!module.featureFlag || flags[module.featureFlag]);
}

/** Available ∧ the current user has any of the module's access permissions. */
export function isModuleActive(module: ModuleManifest, context: ActiveModuleContext): boolean {
  return (
    isModuleAvailable(module, context) &&
    (module.accessPermissions.length === 0 ||
      hasAnyPermission(context.permissions, module.accessPermissions))
  );
}

export function getAvailableModules(
  context: ModuleAvailabilityContext,
  registry: readonly ModuleManifest[] = MODULE_REGISTRY,
): ModuleManifest[] {
  return registry.filter((module) => isModuleAvailable(module, context));
}

export function getActiveModules(
  context: ActiveModuleContext,
  registry: readonly ModuleManifest[] = MODULE_REGISTRY,
): ModuleManifest[] {
  return registry.filter((module) => isModuleActive(module, context));
}
