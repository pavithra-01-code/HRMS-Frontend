import AvailablePoliciesPage from '@/modules/loans-advances/pages/employee/AvailablePoliciesPage';
import { memberOnly } from '../components/memberOnly';

function LoansAvailableScreen() {
  return <AvailablePoliciesPage initialTab="available" />;
}

export default memberOnly(LoansAvailableScreen, 'E-11a', 'Available Loans');
