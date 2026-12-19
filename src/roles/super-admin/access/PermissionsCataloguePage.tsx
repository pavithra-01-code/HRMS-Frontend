import { Navigate } from 'react-router';

/** Legacy catalogue URL — redirect into Roles & Permissions. */
export default function PermissionsCataloguePage() {
  return <Navigate to="/ops/access/roles" replace />;
}
