import { EmployeeExitStatusPage } from '@/modules/offboarding/pages/EmployeeExitStatusPage';

import { memberOnly } from '../components/memberOnly';

function MyExitStatusScreen() {
  return <EmployeeExitStatusPage />;
}

export default memberOnly(MyExitStatusScreen);
