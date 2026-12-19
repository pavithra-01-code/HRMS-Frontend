/** Live candidate and employee onboarding — wired to `/api/v1`. */
import OnboardingDeskPage from '@/modules/lifecycle-ops/pages/OnboardingDeskPage';

export { TermsPage, AddPolicyPackPage } from '@/modules/lifecycle-ops/pages/OnboardSetupPages';
export {
  QuizzesPage,
  TemplatesPage,
  AddQuizPage,
  AddTemplatePage,
} from '@/modules/lifecycle-ops/pages/QuizTemplateBuilders';
export {
  CandidateFlowPage,
  ScreeningPage,
  CandidateReviewPage,
  CandidateConvertPage,
} from '@/modules/lifecycle-ops/pages/CandidateReviewPages';

export { default as InvitationsPage } from '@/modules/lifecycle-ops/pages/InvitationsPage';
export { default as NewInvitationPage } from '@/modules/lifecycle-ops/pages/NewInvitationPage';
export { default as AssignAssetsPage } from '@/modules/lifecycle-ops/pages/OnboardingAssignAssetsPage';

export function EmployeeOnboardingPage() {
  return <OnboardingDeskPage section="dashboard" />;
}

export function EmployeeOnboardingProgressPage() {
  return <OnboardingDeskPage section="in-progress" />;
}

export function EmployeeOnboardingCompletedPage() {
  return <OnboardingDeskPage section="completed" />;
}
