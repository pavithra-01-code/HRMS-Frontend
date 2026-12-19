import { differenceInCalendarDays } from 'date-fns';
import { AlarmClock, CalendarClock, CalendarRange, CircleCheckBig } from 'lucide-react';
import { useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ApprovalRejectDialog } from '../components/ApprovalRejectDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Card, CardContent } from '@/components/ui/card';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import type { Option } from '@/types/common/common.types';

import { ApprovalItemRow } from '../components/ApprovalItemRow';
import {
  APPROVAL_ROUTES,
  APPROVAL_TYPE_META,
  APPROVAL_TYPES,
  DUE_BUCKET_META,
  DUE_BUCKETS,
  THIS_WEEK_DAYS,
  type DueBucket,
} from '../constants/approvals.constants';
import { useApprovalDecision, useApprovalInbox } from '../hooks/useApprovals';
import type { ApprovalItem } from '../types/approvals.types';

const TYPE_OPTIONS: Option[] = APPROVAL_TYPES.map((type) => ({
  value: type,
  label: APPROVAL_TYPE_META[type].label,
}));

function bucketOf(item: ApprovalItem, today: Date): DueBucket {
  const days = differenceInCalendarDays(new Date(item.dueAt), today);
  if (days < 0) return 'OVERDUE';
  if (days === 0) return 'TODAY';
  if (days <= THIS_WEEK_DAYS) return 'THIS_WEEK';
  return 'LATER';
}

function matches(item: ApprovalItem, search: string, type?: string) {
  if (type && item.type !== type) return false;
  const needle = search.trim().toLowerCase();
  return (
    !needle ||
    item.title.toLowerCase().includes(needle) ||
    item.requester.fullName.toLowerCase().includes(needle)
  );
}

/** HR-2 Tasks Inbox · M-2 / TL-2 Approvals Inbox: every request waiting on the user, by due date. */
export default function ApprovalInboxPage() {
  const title = useNavItemLabel(APPROVAL_ROUTES.inbox, 'Approvals Inbox');
  usePageTitle(title);

  const inbox = useApprovalInbox();
  const decision = useApprovalDecision();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>();
  const [rejecting, setRejecting] = useState<ApprovalItem | null>(null);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Requests waiting on you, sorted by when they are due."
      />

      <QueryState query={inbox} loading={<LoadingState rows={6} />}>
        {({ items, completedThisWeek }) => {
          const today = new Date();
          const counts = Object.fromEntries(DUE_BUCKETS.map((bucket) => [bucket, 0])) as Record<
            DueBucket,
            number
          >;
          for (const item of items) counts[bucketOf(item, today)] += 1;

          const visible = items.filter((item) => matches(item, search, type));
          const groups = DUE_BUCKETS.map((bucket) => ({
            bucket,
            items: visible
              .filter((item) => bucketOf(item, today) === bucket)
              .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
          })).filter((group) => group.items.length > 0);

          return (
            <>
              <StatGrid>
                <KpiCard
                  label="Overdue"
                  value={String(counts.OVERDUE)}
                  icon={AlarmClock}
                  tone="danger"
                  footnote="Past their SLA"
                />
                <KpiCard
                  label="Due today"
                  value={String(counts.TODAY)}
                  icon={CalendarClock}
                  tone="warning"
                  footnote="Act before end of day"
                />
                <KpiCard
                  label="Due this week"
                  value={String(counts.THIS_WEEK + counts.LATER)}
                  icon={CalendarRange}
                  tone="info"
                  footnote="Coming up next"
                />
                <KpiCard
                  label="Completed this week"
                  value={String(completedThisWeek)}
                  icon={CircleCheckBig}
                  tone="success"
                  footnote="Approved or rejected"
                />
              </StatGrid>

              <Card>
                <CardContent className="space-y-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <SearchInput onSearch={setSearch} placeholder="Search by request or person" />
                    <FilterSelect
                      label="Request types"
                      value={type}
                      options={TYPE_OPTIONS}
                      onChange={setType}
                      className="sm:ml-auto"
                    />
                  </div>

                  {groups.length === 0 ? (
                    <EmptyState
                      icon={CircleCheckBig}
                      title={items.length === 0 ? 'Inbox zero' : 'No matching requests'}
                      description={
                        items.length === 0
                          ? 'Nothing is waiting on you right now.'
                          : 'Try a different search or request type.'
                      }
                    />
                  ) : (
                    groups.map((group) => (
                      <section key={group.bucket} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-semibold">
                            {DUE_BUCKET_META[group.bucket].label}
                          </h2>
                          <StatusBadge
                            tone={DUE_BUCKET_META[group.bucket].tone}
                            label={String(group.items.length)}
                            dot={false}
                            className="h-5 px-2"
                          />
                        </div>
                        <ul className="space-y-3">
                          {group.items.map((item) => (
                            <ApprovalItemRow
                              key={item.id}
                              item={item}
                              bucket={group.bucket}
                              pending={decision.isPending && decision.variables.id === item.id}
                              onApprove={() =>
                                decision.mutate({
                                  id: item.id,
                                  decision: 'APPROVED',
                                  title: item.title,
                                })
                              }
                              onReject={() => setRejecting(item)}
                            />
                          ))}
                        </ul>
                      </section>
                    ))
                  )}
                </CardContent>
              </Card>
            </>
          );
        }}
      </QueryState>

      <ApprovalRejectDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        description={
          rejecting
            ? `${rejecting.requester.fullName} will be told that “${rejecting.title}” was rejected.`
            : undefined
        }
        pending={decision.isPending}
        onConfirm={async () => {
          if (!rejecting) return;
          await decision.mutateAsync({
            id: rejecting.id,
            decision: 'REJECTED',
            title: rejecting.title,
          });
          setRejecting(null);
        }}
      />
    </PageTransition>
  );
}
