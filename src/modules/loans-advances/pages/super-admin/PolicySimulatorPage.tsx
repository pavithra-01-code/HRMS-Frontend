import { Navigate } from 'react-router';

import { LOANS_ADVANCES_ROUTES } from '../../constants/loansAdvances.constants';

/** Legacy full-page simulator — redirect into Loan Policies with drawer open. */
export default function PolicySimulatorPage() {
  return <Navigate to={`${LOANS_ADVANCES_ROUTES.superAdmin.policies}?simulator=1`} replace />;
}
