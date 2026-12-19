import { AlarmClock, FileSearch, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { ConsentsCard } from '../components/ConsentsCard';
import { DataRequestSheet } from '../components/DataRequestSheet';
import { DataRequestsTable } from '../components/DataRequestsTable';
import { EditRetentionDialog } from '../components/EditRetentionDialog';
import { LegalHoldDialog } from '../components/LegalHoldDialog';
import { RejectRequestDialog } from '../components/RejectRequestDialog';
import { RetentionPoliciesTable } from '../components/RetentionPoliciesTable';
import {
  DATA_CATEGORY_META,
  DUE_SOON_DAYS,
  PRIVACY_ROUTES,
  PURGE_WINDOW_DAYS,
  REQUEST_TYPE_META,
  REQUESTER_DATA_CATEGORY,
  RETENTION_ACTION_META,
  type PrivacyTab,
} from '../constants/privacy.constants';
import { useCompleteRequest, usePrivacyOverview, useSetLegalHold } from '../hooks/usePrivacy';
import type { DataRequest, RetentionPolicy } from '../types/privacy.types';
import { isOpen, overallConsentRate, requestSla } from '../utils/privacyRules';

/** SA-8: data principal requests under the DPDP Act and GDPR, retention schedules and consents. */
export default function PrivacyPage() {
  const title = useNavItemLabel(PRIVACY_ROUTES.home, 'Data Retention & Privacy');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.PRIVACY.MANAGE);
  const overview = usePrivacyOverview();
  const complete = useCompleteRequest();
  const setHold = useSetLegalHold();
  const [tab, setTab] = useState<PrivacyTab>('REQUESTS');
  const [openRequestId, setOpenRequestId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<DataRequest | null>(null);
  const [rejecting, setRejecting] = useState<DataRequest | null>(null);
  const [editing, setEditing] = useState<RetentionPolicy | null>(null);
  const [placingHold, setPlacingHold] = useState<RetentionPolicy | null>(null);
  const [liftingHold, setLiftingHold] = useState<RetentionPolicy | null>(null);

  const requests = overview.data?.requests ?? [];
  const policies = overview.data?.policies ?? [];
  const consents = overview.data?.consents ?? [];
  const openRequest = requests.find((request) => request.id === openRequestId) ?? null;

  const open = requests.filter(isOpen);
  const states = open.map((request) => requestSla(request));
  const overdue = states.filter((state) => state === 'OVERDUE').length;
  const dueSoon = states.filter((state) => state === 'DUE_SOON').length;
  const scheduled = policies.reduce((total, policy) => total + policy.dueForPurge, 0);
  const onHold = policies.filter((policy) => policy.legalHold).length;
  const consentRate = overallConsentRate(consents);

  const heldCategory = openRequest && REQUESTER_DATA_CATEGORY[openRequest.requester.kind];
  const heldPolicy = policies.find(
    (policy) => policy.category === heldCategory && policy.legalHold,
  );
  const holdWarning =
    openRequest?.type === 'ERASURE' && heldPolicy
      ? `${DATA_CATEGORY_META[heldPolicy.category].label} are under legal hold (${heldPolicy.holdReason ?? 'no reason recorded'}). Erase everything else and tell the requester which records are deferred.`
      : undefined;

  const onOpenRequest = useCallback((request: DataRequest) => setOpenRequestId(request.id), []);
  const onToggleHold = useCallback(
    (policy: RetentionPolicy) =>
      policy.legalHold ? setLiftingHold(policy) : setPlacingHold(policy),
    [],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description={
          overview.data
            ? `Answer data requests within the statutory window and keep personal data only as long as needed. Data Protection Officer: ${overview.data.dpo.name} (${overview.data.dpo.email}).`
            : 'Answer data requests within the statutory window and keep personal data only as long as needed.'
        }
      />

      <StatGrid>
        <KpiCard
          label="Open requests"
          value={String(open.length)}
          icon={FileSearch}
          tone="primary"
          footnote={`${open.filter((r) => r.status === 'NEW').length} new · ${open.filter((r) => r.status === 'IN_PROGRESS').length} in progress`}
        />
        <KpiCard
          label={`Due in ${DUE_SOON_DAYS} days`}
          value={String(dueSoon)}
          icon={AlarmClock}
          tone={overdue ? 'danger' : 'warning'}
          footnote={overdue ? `${overdue} past the statutory deadline` : 'Nothing overdue'}
        />
        <KpiCard
          label="Scheduled for purge"
          value={format.number(scheduled)}
          suffix={`in ${PURGE_WINDOW_DAYS} days`}
          icon={Trash2}
          tone="info"
          footnote={`${onHold} ${onHold === 1 ? 'category' : 'categories'} paused by legal hold`}
        />
        <KpiCard
          label="Consent rate"
          value={`${consentRate}%`}
          icon={ShieldCheck}
          tone="success"
          footnote={`Across ${consents.length} processing purposes`}
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <Tabs value={tab} onValueChange={(value) => setTab(value as PrivacyTab)}>
            <TabsList>
              <TabsTrigger value="REQUESTS">Data requests {open.length}</TabsTrigger>
              <TabsTrigger value="RETENTION">Retention policies</TabsTrigger>
              <TabsTrigger value="CONSENTS">Consents</TabsTrigger>
            </TabsList>
            <TabsContent value="REQUESTS" className="mt-4">
              <DataRequestsTable requests={loaded.requests} onOpen={onOpenRequest} />
            </TabsContent>
            <TabsContent value="RETENTION" className="mt-4">
              <RetentionPoliciesTable
                policies={loaded.policies}
                onEdit={setEditing}
                onToggleHold={onToggleHold}
              />
            </TabsContent>
            <TabsContent value="CONSENTS" className="mt-4">
              <ConsentsCard consents={loaded.consents} />
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <DataRequestSheet
        request={openRequest}
        canManage={canManage}
        holdWarning={holdWarning}
        onOpenChange={(next) => !next && setOpenRequestId(null)}
        onComplete={setCompleting}
        onReject={setRejecting}
      />
      <RejectRequestDialog
        request={rejecting}
        onOpenChange={(next) => !next && setRejecting(null)}
      />
      <ConfirmDialog
        open={completing !== null}
        onOpenChange={(next) => !next && setCompleting(null)}
        title={completing ? `Complete ${completing.reference}?` : ''}
        description={
          completing &&
          `${REQUEST_TYPE_META[completing.type].label} request from ${completing.requester.fullName}. They are notified by email and the request is closed in the audit trail.`
        }
        confirmLabel="Complete request"
        onConfirm={() => (completing ? complete.mutateAsync(completing) : undefined)}
      />
      <EditRetentionDialog policy={editing} onOpenChange={(next) => !next && setEditing(null)} />
      <LegalHoldDialog
        policy={placingHold}
        onOpenChange={(next) => !next && setPlacingHold(null)}
      />
      <ConfirmDialog
        open={liftingHold !== null}
        onOpenChange={(next) => !next && setLiftingHold(null)}
        destructive
        title={
          liftingHold
            ? `Lift the legal hold on ${DATA_CATEGORY_META[liftingHold.category].label.toLowerCase()}?`
            : ''
        }
        description={
          liftingHold &&
          `${format.number(liftingHold.heldFromPurge)} records become due for ${RETENTION_ACTION_META[liftingHold.action].label.toLowerCase()} on the next nightly run. Confirm with Legal that the matter is closed.`
        }
        confirmLabel="Lift hold"
        onConfirm={() =>
          liftingHold ? setHold.mutateAsync({ policy: liftingHold, legalHold: false }) : undefined
        }
      />
    </PageTransition>
  );
}
