import { Navigate } from 'react-router';

/** HR-17 historically pointed at a mock run UI; ops runs is the live lifecycle. */
export default function PayrollPage() {
  return <Navigate to="/ops/payroll/runs" replace />;
}
