/** Live induction desks — wired to `/api/v1/induction-checklists`. */
import InductionDeskPage from '@/modules/lifecycle-ops/pages/InductionDeskPage';

export function InductionDashboardPage() {
  return <InductionDeskPage section="dashboard" />;
}

export function InductionProgressPage() {
  return <InductionDeskPage section="in-progress" />;
}

export function InductionCompletedPage() {
  return <InductionDeskPage section="completed" />;
}

export function InductionChecklistsPage() {
  return <InductionDeskPage section="checklists" />;
}

export function InductionOnboardingChecklistPage() {
  return <InductionDeskPage section="checklists" eventType="NewJoiner" />;
}

export function InductionOffboardingChecklistPage() {
  return <InductionDeskPage section="checklists" eventType="Offboarding" />;
}

export function InductionReportsPage() {
  return <InductionDeskPage section="reports" />;
}
