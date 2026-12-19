import { Link } from 'react-router';

import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/route.constants';
import { useAuth } from '@/hooks/auth/useAuth';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { primaryRoleName } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';

/** Account identity + honest password/reset guidance (no fake MFA/session lists). */
export default function AccountSecurityPage() {
  const { user } = useAuth();
  const roleName = usePermissionStore((state) => primaryRoleName(state.roles));
  const t = useT();
  usePageTitle(t('Account & Security'));

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Account & Security')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Your signed-in identity and how to change your password.')}
        </p>
      </div>

      <div className="flex items-start gap-4 rounded-2xl border bg-card p-5 shadow-sm">
        <UserAvatar name={user.fullName} src={user.avatarUrl} size="lg" />
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-base font-semibold">{user.fullName}</p>
          <p className="text-muted-foreground">{user.email}</p>
          {user.employeeId ? (
            <p className="text-muted-foreground">
              {t('Employee ID')}: {String(user.employeeId)}
            </p>
          ) : null}
          <p className="text-muted-foreground">
            {t('Organisation')}: {user.companyName}
          </p>
          {roleName ? (
            <p className="text-muted-foreground">
              {t('Workspace')}: {t(roleName)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold">{t('Password')}</h2>
        <p className="text-sm text-muted-foreground">
          {t(
            'Use the forgot-password flow to set a new password with a secure email link. Administrators can also reset passwords from Access Control.',
          )}
        </p>
        <Button asChild variant="outline">
          <Link to={ROUTES.forgotPassword}>{t('Reset password via email')}</Link>
        </Button>
      </div>

      <div className="rounded-2xl border bg-muted/40 p-5 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">{t('MFA and active sessions')}</p>
        <p className="mt-1">
          {t(
            'Self-service MFA enrolment and session management are not available in this release. Your current session ends when you sign out.',
          )}
        </p>
      </div>
    </div>
  );
}
