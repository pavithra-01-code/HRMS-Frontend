import { differenceInCalendarDays, parseISO } from 'date-fns';
import { BookCheck, Download, Eye, FileClock, Megaphone, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { AnnouncementSheet } from '../components/AnnouncementSheet';
import { AnnouncementsTable } from '../components/AnnouncementsTable';
import { NewAnnouncementDialog } from '../components/NewAnnouncementDialog';
import { PoliciesTable } from '../components/PoliciesTable';
import { PolicySheet } from '../components/PolicySheet';
import { PublishVersionDialog } from '../components/PublishVersionDialog';
import { ReachByCategoryCard } from '../components/ReachByCategoryCard';
import { ScheduledCard } from '../components/ScheduledCard';
import {
  ACK_STATE_META,
  ACK_TARGET,
  COMMUNICATIONS_ROUTES,
  POLICY_CATEGORY_LABELS,
  type CommunicationTab,
} from '../constants/communications.constants';
import {
  useCommunicationsOverview,
  useRemindPolicy,
  useTogglePin,
} from '../hooks/useCommunications';
import type { Announcement, Policy } from '../types/communications.types';
import { ackRate, ackState, overallAckRate, pendingAcks } from '../utils/communicationStats';

/** Announcements published within this many days count as recent. */
const RECENT_DAYS = 30;

/** HR-22: the company announcement feed and the policy library with acknowledgement tracking. */
export default function CommunicationsPage() {
  const title = useNavItemLabel(COMMUNICATIONS_ROUTES.home, 'Announcements & Policies');
  usePageTitle(title);

  const { can } = usePermission();
  const overview = useCommunicationsOverview();
  const departments = useDepartmentOptions();
  const togglePin = useTogglePin();
  const remind = useRemindPolicy();
  const [tab, setTab] = useState<CommunicationTab>('ANNOUNCEMENTS');
  const [composing, setComposing] = useState(false);
  const [openAnnouncementId, setOpenAnnouncementId] = useState<string | null>(null);
  const [openPolicyId, setOpenPolicyId] = useState<string | null>(null);
  const [versioning, setVersioning] = useState<Policy | null>(null);

  const announcements = overview.data?.announcements ?? [];
  const policies = overview.data?.policies ?? [];
  const openAnnouncement = announcements.find((item) => item.id === openAnnouncementId) ?? null;
  const openPolicy = policies.find((policy) => policy.id === openPolicyId) ?? null;

  const recent = announcements.filter(
    (item) =>
      item.status === 'PUBLISHED' &&
      differenceInCalendarDays(new Date(), parseISO(item.publishAt)) < RECENT_DAYS,
  );
  const scheduled = announcements.filter((item) => item.status === 'SCHEDULED').length;
  const recentAudience = recent.reduce((total, item) => total + item.audienceSize, 0);
  const recentRead = recent.reduce((total, item) => total + item.readCount, 0);
  const tracked = policies.filter((policy) => policy.requiresAck);
  const pending = tracked.reduce((total, policy) => total + pendingAcks(policy), 0);
  const behind = tracked.filter((policy) => ackState(policy) === 'BEHIND').length;
  const overallAck = overallAckRate(policies);

  const onTogglePin = useCallback(
    (announcement: Announcement) => togglePin.mutate(announcement),
    [togglePin],
  );
  const onOpenAnnouncement = useCallback(
    (announcement: Announcement) => setOpenAnnouncementId(announcement.id),
    [],
  );
  const onRemind = useCallback((policy: Policy) => remind.mutate(policy), [remind]);
  const onOpenPolicy = useCallback((policy: Policy) => setOpenPolicyId(policy.id), []);

  const exportAcknowledgements = () =>
    exportCsv('policy-acknowledgements.csv', policies, [
      { header: 'Policy', value: (p) => p.title },
      { header: 'Category', value: (p) => POLICY_CATEGORY_LABELS[p.category] },
      { header: 'Version', value: (p) => p.version },
      { header: 'Effective from', value: (p) => p.effectiveFrom },
      { header: 'Owner', value: (p) => p.owner },
      { header: 'Assigned', value: (p) => (p.requiresAck ? p.assigned : '') },
      { header: 'Acknowledged', value: (p) => (p.requiresAck ? p.acknowledged : '') },
      { header: 'Acknowledged %', value: (p) => (p.requiresAck ? ackRate(p) : '') },
      { header: 'Status', value: (p) => ACK_STATE_META[ackState(p)].label },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Keep everyone informed and make sure policies are read and signed off."
        actions={
          tab === 'ANNOUNCEMENTS'
            ? can(PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS) && (
                <Button onClick={() => setComposing(true)}>
                  <Plus aria-hidden />
                  New announcement
                </Button>
              )
            : policies.length > 0 && (
                <Button variant="outline" onClick={exportAcknowledgements}>
                  <Download aria-hidden />
                  Export
                </Button>
              )
        }
      />

      <StatGrid>
        <KpiCard
          label="Announcements"
          value={String(recent.length)}
          suffix={`in ${RECENT_DAYS} days`}
          icon={Megaphone}
          tone="primary"
          footnote={`${scheduled} scheduled`}
        />
        <KpiCard
          label="Read rate"
          value={`${recentAudience ? Math.round((recentRead / recentAudience) * 100) : 0}%`}
          icon={Eye}
          tone="info"
          footnote="Across recent announcements"
        />
        <KpiCard
          label="Policies acknowledged"
          value={`${overallAck}%`}
          icon={BookCheck}
          tone={overallAck >= ACK_TARGET ? 'success' : 'warning'}
          footnote={`Target ${ACK_TARGET}% across ${tracked.length} policies`}
        />
        <KpiCard
          label="Pending sign-offs"
          value={String(pending)}
          icon={FileClock}
          tone="danger"
          footnote={`${behind} ${behind === 1 ? 'policy' : 'policies'} behind target`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState variant="page" />}>
        {(loaded) => (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <ScheduledCard announcements={loaded.announcements} />
              <ReachByCategoryCard announcements={loaded.announcements} />
            </div>
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as CommunicationTab)}
              className="min-w-0"
            >
              <TabsList className="w-full sm:w-fit">
                <TabsTrigger value="ANNOUNCEMENTS">
                  Announcements {loaded.announcements.length}
                </TabsTrigger>
                <TabsTrigger value="POLICIES">Policies {loaded.policies.length}</TabsTrigger>
              </TabsList>
              <TabsContent value="ANNOUNCEMENTS" className="mt-2 min-w-0">
                <AnnouncementsTable
                  announcements={loaded.announcements}
                  onOpen={onOpenAnnouncement}
                  onTogglePin={onTogglePin}
                />
              </TabsContent>
              <TabsContent value="POLICIES" className="mt-2 min-w-0">
              <PoliciesTable
                policies={loaded.policies}
                onOpen={onOpenPolicy}
                onRemind={onRemind}
                  onNewVersion={setVersioning}
                />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </QueryState>

      <AnnouncementSheet
        announcement={openAnnouncement}
        onOpenChange={(open) => !open && setOpenAnnouncementId(null)}
        onTogglePin={onTogglePin}
      />
      <NewAnnouncementDialog
        open={composing}
        departments={departments.data ?? []}
        onOpenChange={setComposing}
      />
      <PolicySheet
        policy={openPolicy}
        onOpenChange={(open) => !open && setOpenPolicyId(null)}
        onRemind={onRemind}
        onNewVersion={setVersioning}
      />
      <PublishVersionDialog
        policy={versioning}
        onOpenChange={(open) => !open && setVersioning(null)}
      />
    </PageTransition>
  );
}
