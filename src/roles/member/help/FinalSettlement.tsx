import { EmployeeFinalSettlementPage } from '@/modules/offboarding/pages/EmployeeFinalSettlementPage';

import { memberOnly } from '../components/memberOnly';

function FinalSettlementScreen() {
  return <EmployeeFinalSettlementPage />;
}

export default memberOnly(FinalSettlementScreen);
