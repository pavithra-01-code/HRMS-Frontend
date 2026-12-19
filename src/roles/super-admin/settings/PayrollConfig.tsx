import { Navigate } from 'react-router';

/** Super Admin payroll config → live company components, formulas and payslip look. */
export default function PayrollConfig() {
  return <Navigate to="/ops/payroll/configuration" replace />;
}
