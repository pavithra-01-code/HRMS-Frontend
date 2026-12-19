import { Navigate, useLocation } from 'react-router';

import {
  configurationWorkspacePath,
  WORKSPACE_STANDALONE_REDIRECTS,
  type WorkspaceModuleKey,
} from '../constants/globalPayroll.constants';

/**
 * Secondary entry: standalone Global Payroll module routes redirect into
 * Payroll Setup with the matching `?module=` step, preserving context query params.
 */
export default function GlobalPayrollWorkspaceRedirectPage({
  module,
}: {
  module?: WorkspaceModuleKey;
}) {
  const location = useLocation();
  const resolved =
    module ??
    WORKSPACE_STANDALONE_REDIRECTS[location.pathname] ??
    WORKSPACE_STANDALONE_REDIRECTS[
      location.pathname.endsWith('/')
        ? location.pathname.slice(0, -1)
        : location.pathname
    ];

  const base = configurationWorkspacePath(resolved);
  const incoming = new URLSearchParams(location.search);
  incoming.delete('module');
  const suffix = incoming.toString();
  const to = suffix ? `${base}&${suffix}` : base;

  return <Navigate to={to} replace state={location.state} />;
}
