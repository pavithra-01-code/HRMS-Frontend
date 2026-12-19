import { Navigate } from 'react-router';

/** HR-9 mock onboarding → live candidate invitations desk. */
export default function OnboardingPage() {
  return <Navigate to="/ops/onboard/invitations" replace />;
}
