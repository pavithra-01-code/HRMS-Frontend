import LoanStatementPage from '@/modules/loans-advances/pages/employee/LoanStatementPage';
import { memberOnly } from '../components/memberOnly';

function LoansStatementScreen() {
  return <LoanStatementPage />;
}

export default memberOnly(LoansStatementScreen, 'E-11d', 'Loan Statement');
