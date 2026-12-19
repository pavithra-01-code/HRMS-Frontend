import { PowerOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';
import { ROLES } from '@/constants/role.constants';
import { useModuleAccess } from '@/hooks/modules/useModuleAccess';
import { usePermissionStore } from '@/stores/permission/permission.store';

/**
 * Shows a notice instead of the page when the URL belongs to a module the company switched off
 * in Access Control → Modules (e.g. an old bookmark to India Payroll).
 */
export function ModuleOffGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const off = useModuleAccess().moduleForPath(pathname);
  const isSuperAdmin = usePermissionStore((state) => state.roles.includes(ROLES.SUPER_ADMIN));

  if (!off) return children;

  const what = off.kind === 'screen' ? `This screen (in ${off.module.label})` : 'This module';
  return (
    <EmptyState
      icon={PowerOff}
      title={`${off.label} is turned off`}
      description={
        isSuperAdmin
          ? `${what} is turned off for your company. Its data is kept; turn it back on in Access Control → Modules.`
          : `${what} is turned off for your company. Ask your Super Admin if you need it.`
      }
      action={
        isSuperAdmin ? (
          <Button asChild>
            <Link to="/ops/access/modules">Open Modules</Link>
          </Button>
        ) : undefined
      }
    />
  );
}
