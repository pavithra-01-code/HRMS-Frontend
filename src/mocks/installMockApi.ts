import type { AxiosInstance } from 'axios';

import { accessControlHandlers } from './handlers/accessControl.handlers';
import { aiPoliciesHandlers } from './handlers/aiPolicies.handlers';
import { analyticsHandlers } from './handlers/analytics.handlers';
import { approvalsHandlers } from './handlers/approvals.handlers';
import { attendanceHandlers } from './handlers/attendance.handlers';
import { auditHandlers } from './handlers/audit.handlers';
import { authHandlers } from './handlers/auth.handlers';
import { billingHandlers } from './handlers/billing.handlers';
import { communicationsHandlers } from './handlers/communications.handlers';
import { customizationHandlers } from './handlers/customization.handlers';
import { dashboardHandlers } from './handlers/dashboard.handlers';
import { documentsHandlers } from './handlers/documents.handlers';
import { employeeHandlers } from './handlers/employee.handlers';
import { engagementHandlers } from './handlers/engagement.handlers';
import { helpdeskHandlers } from './handlers/helpdesk.handlers';
import { holidaysHandlers } from './handlers/holidays.handlers';
import { integrationsHandlers } from './handlers/integrations.handlers';
import { learningHandlers } from './handlers/learning.handlers';
import { leaveHandlers } from './handlers/leave.handlers';
import { offboardingHandlers } from './handlers/offboarding.handlers';
import { onboardingHandlers } from './handlers/onboarding.handlers';
import { organizationHandlers } from './handlers/organization.handlers';
import { payrollHandlers } from './handlers/payroll.handlers';
import { companyLoansHandlers } from './handlers/companyLoans.handlers';
import { performanceHandlers } from './handlers/performance.handlers';
import { privacyHandlers } from './handlers/privacy.handlers';
import { recruitmentHandlers } from './handlers/recruitment.handlers';
import { reportsHandlers } from './handlers/reports.handlers';
import { settingsHandlers } from './handlers/settings.handlers';
import { shiftsHandlers } from './handlers/shifts.handlers';
import { systemHandlers } from './handlers/system.handlers';
import { createMockAdapter, type MockRoute } from './mockServer';

const LATENCY_MS = 350;

const tenantHandlers: MockRoute[] = [
  { method: 'GET', path: '/tenant/config', handler: () => ({ data: {} }) },
];

/**
 * Development-only backend stand-in, enabled with VITE_API_MOCKING=true. bootstrap imports it
 * behind a static env check, so it is not part of production bundles.
 */
export function installMockApi(client: AxiosInstance): void {
  client.defaults.adapter = createMockAdapter(
    [
      ...authHandlers,
      ...employeeHandlers,
      ...dashboardHandlers,
      ...approvalsHandlers,
      ...organizationHandlers,
      ...documentsHandlers,
      ...recruitmentHandlers,
      ...onboardingHandlers,
      ...offboardingHandlers,
      ...attendanceHandlers,
      ...shiftsHandlers,
      ...leaveHandlers,
      ...holidaysHandlers,
      ...payrollHandlers,
      ...companyLoansHandlers,
      ...performanceHandlers,
      ...learningHandlers,
      ...engagementHandlers,
      ...helpdeskHandlers,
      ...communicationsHandlers,
      ...reportsHandlers,
      ...billingHandlers,
      ...integrationsHandlers,
      ...customizationHandlers,
      ...accessControlHandlers,
      ...auditHandlers,
      ...privacyHandlers,
      ...aiPoliciesHandlers,
      ...analyticsHandlers,
      ...systemHandlers,
      ...settingsHandlers,
      ...tenantHandlers,
    ],
    LATENCY_MS,
  );
  console.warn('[mock api] Requests are served by src/mocks (VITE_API_MOCKING=true).');
}
