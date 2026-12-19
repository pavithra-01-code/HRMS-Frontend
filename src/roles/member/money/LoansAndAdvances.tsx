import AvailablePoliciesPage from '@/modules/loans-advances/pages/employee/AvailablePoliciesPage';
import { memberOnly } from '../components/memberOnly';

function LoansScreen() {
  return <AvailablePoliciesPage initialTab="available" />;
}

export default memberOnly(LoansScreen, 'E-11', 'Loans & Advances');
