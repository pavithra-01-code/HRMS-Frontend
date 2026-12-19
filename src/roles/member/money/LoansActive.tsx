import AvailablePoliciesPage from '@/modules/loans-advances/pages/employee/AvailablePoliciesPage';
import { memberOnly } from '../components/memberOnly';

function LoansActiveScreen() {
  return <AvailablePoliciesPage initialTab="active" />;
}

export default memberOnly(LoansActiveScreen, 'E-11c', 'My Active Loans');
