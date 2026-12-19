import { BadgeCheck, Building2, ListTree, Users } from 'lucide-react';

import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';

import { SettingsLinkList } from '../components/SettingsLinkList';
import { OPS_LINKS } from '../constants/workplaceSettings.constants';

export default function OrganizationSettingsIndex() {
  const t = useT();
  usePageTitle(t('Organization'));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Organization')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Company structure and master data used across HRMS.')}
        </p>
      </div>
      <SettingsLinkList
        items={[
          {
            title: t('Company'),
            description: t('Details, address and legal information'),
            to: OPS_LINKS.company,
            icon: Building2,
          },
          {
            title: t('Departments'),
            description: t('Create and manage departments'),
            to: OPS_LINKS.departments,
            icon: Users,
          },
          {
            title: t('Designations'),
            description: t('Job designations and grade levels'),
            to: OPS_LINKS.designations,
            icon: BadgeCheck,
          },
          {
            title: t('Employee Categories'),
            description: t('Permanent, Contract, Probation, Intern and other lookup values'),
            to: OPS_LINKS.lookupValues,
            icon: ListTree,
          },
        ]}
      />
    </div>
  );
}
