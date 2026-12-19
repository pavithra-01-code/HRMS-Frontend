import { Shield, Users } from 'lucide-react';

import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';

import { SettingsLinkList } from '../components/SettingsLinkList';
import { OPS_LINKS } from '../constants/workplaceSettings.constants';

export default function AccessControlSettingsIndex() {
  const t = useT();
  usePageTitle(t('Access Control'));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Access Control')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Roles, permissions and user accounts.')}
        </p>
      </div>
      <SettingsLinkList
        items={[
          {
            title: t('Roles & Permissions'),
            description: t('Role definitions and access configuration'),
            to: OPS_LINKS.roles,
            icon: Shield,
          },
          {
            title: t('User Management'),
            description: t('Invite, activate and reset access'),
            to: OPS_LINKS.users,
            icon: Users,
          },
        ]}
      />
    </div>
  );
}
