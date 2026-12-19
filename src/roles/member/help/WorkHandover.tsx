import { EmployeeWorkHandoverPage } from '@/modules/offboarding/pages/EmployeeWorkHandoverPage';

import { memberOnly } from '../components/memberOnly';

function WorkHandoverScreen() {
  return <EmployeeWorkHandoverPage />;
}

export default memberOnly(WorkHandoverScreen);
