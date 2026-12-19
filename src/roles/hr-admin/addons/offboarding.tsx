/** Live people offboarding desks — wired to `/api/v1/offboardings`. */
import OffboardingDeskPage from '@/modules/lifecycle-ops/pages/OffboardingDeskPage';

export { default as AssetHandoverPage } from '@/modules/offboarding/pages/OpsAssetHandoverPage';
export { default as FeedbackFormsPage } from '@/modules/offboarding/pages/OpsExitFeedbackFormsPage';

export function ExitDashboardPage() {
  return <OffboardingDeskPage section="dashboard" />;
}

export function ExitInterviewPage() {
  return <OffboardingDeskPage section="interviews" />;
}

export function EmployeeOffboardingPage() {
  return <OffboardingDeskPage section="inprogress" />;
}

export function ClearancesPage() {
  return <OffboardingDeskPage section="checklists" />;
}

export function ExceptionsPage() {
  return <OffboardingDeskPage section="exceptions" />;
}

export function SettlementPage() {
  return <OffboardingDeskPage section="final-settlement" />;
}

export { default as ApproverConfigPage } from '@/modules/lifecycle-ops/pages/OffboardingApproverConfigPage';
// Drawer host: ApproverConfigPage opens OffboardingApproverConfigDrawer over Employee Offboarding.

export function ExitDocumentsPage() {
  return <OffboardingDeskPage section="letters" />;
}

export function ExitReportsPage() {
  return <OffboardingDeskPage section="reports" />;
}
