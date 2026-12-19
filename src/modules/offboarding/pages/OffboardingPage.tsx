import { Navigate } from 'react-router';

/** HR-12 mock offboarding → live exit desk. */
export default function OffboardingPage() {
  return <Navigate to="/ops/offboarding/dashboard" replace />;
}
