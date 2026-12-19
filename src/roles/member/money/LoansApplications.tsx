import AvailablePoliciesPage from '@/modules/loans-advances/pages/employee/AvailablePoliciesPage';
import { memberOnly } from '../components/memberOnly';

function LoansApplicationsScreen() {
  return <AvailablePoliciesPage initialTab="applications" />;
}

export default memberOnly(LoansApplicationsScreen, 'E-11b', 'My Applications');
