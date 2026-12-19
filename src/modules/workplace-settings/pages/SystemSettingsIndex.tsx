import { Bell, Mail, MessageSquare, ScrollText, Settings2, Tags } from 'lucide-react';

import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';

import { SettingsLinkList } from '../components/SettingsLinkList';
import { OPS_LINKS, WORKPLACE_SETTINGS_ROUTES } from '../constants/workplaceSettings.constants';

export default function SystemSettingsIndex() {
  const t = useT();
  usePageTitle(t('System'));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('System')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Templates, lookups, announcements and audit.')}
        </p>
      </div>
      <SettingsLinkList
        items={[
          {
            title: t('Email Templates'),
            description: t('Transactional and HR email content'),
            to: OPS_LINKS.emailTemplates,
            icon: Mail,
          },
          {
            title: t('SMS Templates'),
            description: t('SMS message templates'),
            to: OPS_LINKS.smsTemplates,
            icon: MessageSquare,
          },
          {
            title: t('Notification Rules'),
            description: t('When and how the system notifies people'),
            to: OPS_LINKS.notificationRules,
            icon: Bell,
          },
          {
            title: t('Lookup Categories'),
            description: t('Master lookup categories'),
            to: OPS_LINKS.lookupCategories,
            icon: Tags,
          },
          {
            title: t('Lookup Values'),
            description: t('Values including employee categories'),
            to: OPS_LINKS.lookupValues,
            icon: Tags,
          },
          {
            title: t('Announcements'),
            description: t('Company-wide announcements'),
            to: OPS_LINKS.announcements,
            icon: Bell,
          },
          {
            title: t('Audit Logs'),
            description: t('Security and configuration history'),
            to: OPS_LINKS.auditLogs,
            icon: ScrollText,
          },
          {
            title: t('System Preferences'),
            description: t('Regional defaults, security policy and backups (design/mock where noted)'),
            to: WORKPLACE_SETTINGS_ROUTES.systemPreferences,
            icon: Settings2,
          },
        ]}
      />
    </div>
  );
}
