import { Navigate } from 'react-router';

/** Super Admin payroll overview → live ops runs lifecycle. */
export default function Payroll() {
  return <Navigate to="/ops/payroll/runs" replace />;
}
