import LoanRequestQueuePage from '@/modules/loans-advances/pages/hr-admin/LoanRequestQueuePage';
import WorkplaceDeskPage from '@/modules/workplace-ops/pages/WorkplaceDeskPage';
import WorkplaceGapDeskPage from '@/modules/workplace-ops/pages/WorkplaceGapDeskPage';

export function ExpenseApprovalsPage() {
  return <WorkplaceDeskPage section="expense-approvals" />;
}
export function HelpdeskAdminPage() {
  return <WorkplaceDeskPage section="helpdesk" />;
}
export { default as AnnouncementsAdminPage } from '@/modules/settings-ops/pages/AnnouncementsPage';
export function TrainingAdminPage() {
  return <WorkplaceDeskPage section="training" />;
}
export function TeamPerformancePage() {
  return <WorkplaceDeskPage section="performance" />;
}
export function SurveysAdminPage() {
  return <WorkplaceDeskPage section="surveys" />;
}
export function JobsPage() {
  return <WorkplaceDeskPage section="jobs" />;
}
export function CandidatesPage() {
  return <WorkplaceDeskPage section="candidates" />;
}
export { default as LookupValuesPage } from '@/modules/settings-ops/pages/LookupValuesPage';
export { default as InsightsReportsPage } from '@/modules/reports/pages/ReportsPage';
export function OvertimeApprovalsPage() {
  return <WorkplaceGapDeskPage section="overtime-approvals" />;
}
export function IncentiveApprovalsPage() {
  return <WorkplaceGapDeskPage section="incentive-approvals" />;
}
export function LoanApprovalsPage() {
  // Company-loan HR/Approvals queue (Submitted → HR Approved → Awaiting Disbursement).
  return <LoanRequestQueuePage />;
}
export function TeamTrainingPage() {
  return <WorkplaceGapDeskPage section="team-training" />;
}
export function InterviewsPage() {
  return <WorkplaceGapDeskPage section="interviews" />;
}
export function OffersPage() {
  return <WorkplaceGapDeskPage section="offers" />;
}
export function CandidateDocumentsPage() {
  return <WorkplaceGapDeskPage section="candidate-documents" />;
}
export function KnowledgeBasePage() {
  return <WorkplaceGapDeskPage section="knowledge-base" />;
}
export function SurveyResultsPage() {
  return <WorkplaceGapDeskPage section="survey-results" />;
}
export function HelpdeskReportsPage() {
  return <WorkplaceGapDeskPage section="helpdesk-reports" />;
}
export { default as SmsTemplatesPage } from '@/modules/settings-ops/pages/SmsTemplatesPage';
export { default as PayrollPolicyPage } from '@/modules/payroll-ops/pages/PayrollConfigurationPage';
export { default as StatutoryRulesPage } from '@/modules/payroll-ops/pages/PayrollConfigurationPage';
export function BiometricDevicesPage() {
  return <WorkplaceGapDeskPage section="biometric-devices" />;
}
export function ApprovalWorkflowsPage() {
  return <WorkplaceGapDeskPage section="approval-workflows" />;
}
export { default as IntegrationsPage } from '@/modules/settings-ops/pages/IntegrationsPage';
export function PayrollProfilesPage() {
  return <WorkplaceGapDeskPage section="payroll-profiles" />;
}
export function PayrollSecurityPage() {
  return <WorkplaceGapDeskPage section="payroll-security" />;
}
export function PayrollCalendarPage() {
  return <WorkplaceGapDeskPage section="payroll-calendar" />;
}
export function AllowancesPage() {
  return <WorkplaceGapDeskPage section="allowances" />;
}
export function DeductionsPage() {
  return <WorkplaceGapDeskPage section="deductions" />;
}
