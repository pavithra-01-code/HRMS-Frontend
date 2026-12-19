import { Link } from 'react-router';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { usePermission } from '@/hooks/auth/usePermission';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { PERMISSIONS } from '@/permissions/permissions';
import { useUiStore } from '@/stores/ui/ui.store';

import { OPS_LINKS } from '../constants/workplaceSettings.constants';

const TOGGLES = [
  { key: 'inApp', label: 'In-app notifications', hint: 'Celebrations and in-product alerts' },
  { key: 'email', label: 'Email notifications', hint: 'Preference only — delivery follows organisation rules' },
  { key: 'leave', label: 'Leave notifications', hint: 'Leave requests and balance updates' },
  { key: 'attendance', label: 'Attendance notifications', hint: 'Punch, regularisation and exceptions' },
  { key: 'payroll', label: 'Payroll notifications', hint: 'Payslip release and payroll milestones' },
  { key: 'approvals', label: 'Approval notifications', hint: 'Items waiting for your action' },
  { key: 'system', label: 'System notifications', hint: 'Announcements and maintenance notices' },
] as const;

/** Personal notification toggles (device-local) plus links to live org rules for admins. */
export default function NotificationsSettingsPage() {
  const prefs = useUiStore((state) => state.notificationPrefs);
  const setNotificationPrefs = useUiStore((state) => state.setNotificationPrefs);
  const { can } = usePermission();
  const t = useT();
  usePageTitle(t('Notifications'));
  const canManageRules = can(PERMISSIONS.SYSTEM.MANAGE);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Notifications')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Choose which alerts you want on this device. Organisation delivery rules may still apply.')}
        </p>
      </div>

      <div className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
        {TOGGLES.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3 p-4">
            <Label htmlFor={`notif-${item.key}`} className="flex-col items-start gap-0.5">
              <span className="text-sm font-medium">{t(item.label)}</span>
              <span className="text-xs font-normal text-muted-foreground">{t(item.hint)}</span>
            </Label>
            <Switch
              id={`notif-${item.key}`}
              checked={prefs[item.key]}
              onCheckedChange={(checked) => setNotificationPrefs({ [item.key]: checked })}
            />
          </div>
        ))}
      </div>

      {canManageRules ? (
        <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {t('Manage organisation notification rules and email delivery in')}{' '}
          <Link
            to={OPS_LINKS.notificationRules}
            className="font-medium text-primary hover:underline"
          >
            {t('Notification Rules')}
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
