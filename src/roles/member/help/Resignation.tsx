import { EmployeeExitRequestPage } from '@/modules/offboarding/pages/EmployeeExitRequestPage';

import { memberOnly } from '../components/memberOnly';

/** Page 1 — Member Exit Request. */
function ResignationScreen() {
  return <EmployeeExitRequestPage />;
}

export default memberOnly(ResignationScreen);
