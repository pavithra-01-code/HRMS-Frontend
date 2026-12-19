import { Plug } from 'lucide-react';

import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';

import { SettingsLinkList } from '../components/SettingsLinkList';
import { OPS_LINKS } from '../constants/workplaceSettings.constants';

export default function IntegrationsSettingsIndex() {
  const t = useT();
  usePageTitle(t('Integrations'));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Integrations')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Biometric, email, SMS and external services. Status comes from the live integrations screen.')}
        </p>
      </div>
      <SettingsLinkList
        items={[
          {
            title: t('Integrations desk'),
            description: t('Configure and review connected services'),
            to: OPS_LINKS.integrations,
            icon: Plug,
          },
        ]}
      />
    </div>
  );
}
