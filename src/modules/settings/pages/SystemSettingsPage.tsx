import { BellRing, DatabaseBackup, Globe2, ShieldCheck } from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { BackupsTab } from '../components/BackupsTab';
import { GeneralSettingsForm } from '../components/GeneralSettingsForm';
import { NotificationSettingsForm } from '../components/NotificationSettingsForm';
import { SecuritySettingsForm } from '../components/SecuritySettingsForm';
import { SummaryStrip } from '../components/SummaryStrip';
import { UnsavedTabDialogs } from '../components/UnsavedTabDialogs';
import { SETTINGS_ROUTES } from '../constants/settings.constants';
import {
  BACKUP_FREQUENCY_LABELS,
  CHANNELS,
  DOMAIN_STATUS_META,
  SYSTEM_TAB_LABELS,
  SYSTEM_TABS,
  TIME_FORMAT_LABELS,
} from '../constants/system.constants';
import { useGuardedTabs } from '../hooks/useGuardedTabs';
import { useSystemSettings } from '../hooks/useSystemSettings';
import { mfaCoverage } from '../utils/systemSettings';

/** Settings · System: regional defaults, security policy, notifications, and data & backups. */
export default function SystemSettingsPage() {
  const title = useNavItemLabel(SETTINGS_ROUTES.system, 'System');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.SYSTEM.MANAGE);
  const system = useSystemSettings();
  const guard = useGuardedTabs(SYSTEM_TABS, 'GENERAL');

  const data = system.data;
  const channelsOn = data
    ? CHANNELS.filter((channel) => data.notifications.channels[channel]).length
    : 0;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Regional defaults, sign-in security, notification channels, and backups for the whole tenant."
      />

      {data && (
        <SummaryStrip
          items={[
            {
              label: 'Timezone',
              value: data.general.timezone,
              hint: `${data.general.dateFormat} · ${TIME_FORMAT_LABELS[data.general.timeFormat]}`,
              icon: Globe2,
            },
            {
              label: 'MFA coverage',
              value: `${mfaCoverage(data.security.mfa)}% of people`,
              hint: `Idle sign-out after ${data.security.sessionIdleMinutes} min`,
              icon: ShieldCheck,
              tone: 'success',
            },
            {
              label: 'Notification channels',
              value: `${channelsOn} of ${CHANNELS.length} on`,
              hint: `${data.notifications.domain} · ${DOMAIN_STATUS_META[data.notifications.domainStatus].label}`,
              icon: BellRing,
              tone: data.notifications.domainStatus === 'VERIFIED' ? 'info' : 'warning',
            },
            {
              label: 'Last backup',
              value: format.dateTime(data.backups.lastBackupAt),
              hint: BACKUP_FREQUENCY_LABELS[data.backups.frequency],
              icon: DatabaseBackup,
              tone: 'violet',
            },
          ]}
        />
      )}

      <QueryState query={system} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <Tabs value={guard.tab} onValueChange={guard.requestTab}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              {SYSTEM_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab} className="px-3 py-1.5">
                  {SYSTEM_TAB_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="GENERAL" className="mt-4">
              <GeneralSettingsForm
                settings={loaded.general}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
            <TabsContent value="SECURITY" className="mt-4">
              <SecuritySettingsForm
                settings={loaded.security}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
            <TabsContent value="NOTIFICATIONS" className="mt-4">
              <NotificationSettingsForm
                settings={loaded.notifications}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
            <TabsContent value="DATA" className="mt-4">
              <BackupsTab
                settings={loaded.backups}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <UnsavedTabDialogs guard={guard} />
    </PageTransition>
  );
}
