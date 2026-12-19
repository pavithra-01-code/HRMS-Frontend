import { BellRing, FilePlus2 } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import {
  ACK_STATE_META,
  ACK_TARGET,
  POLICY_CATEGORY_LABELS,
} from '../constants/communications.constants';
import type { Policy } from '../types/communications.types';
import { ackRate, ackState, pendingAcks } from '../utils/communicationStats';

interface PolicySheetProps {
  policy: Policy | null;
  onOpenChange: (open: boolean) => void;
  onRemind: (policy: Policy) => void;
  onNewVersion: (policy: Policy) => void;
}

export function PolicySheet({ policy, onOpenChange, onRemind, onNewVersion }: PolicySheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.COMMUNICATIONS.MANAGE_POLICIES);
  const state = policy ? ackState(policy) : 'INFO_ONLY';
  const pending = policy ? pendingAcks(policy) : 0;

  return (
    <SideSheet
      open={policy !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={policy?.title}
      description={policy?.summary}
      header={
        policy && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge tone="primary" label={`v${policy.version}`} dot={false} />
            <StatusBadge tone={ACK_STATE_META[state].tone} label={ACK_STATE_META[state].label} />
          </div>
        )
      }
      footer={
        policy &&
        canManage && (
          <>
            {policy.requiresAck && (
              <Button variant="outline" disabled={!pending} onClick={() => onRemind(policy)}>
                <BellRing aria-hidden />
                Remind {pending}
              </Button>
            )}
            <Button onClick={() => onNewVersion(policy)}>
              <FilePlus2 aria-hidden />
              New version
            </Button>
          </>
        )
      }
    >
      {policy && (
        <>
          {policy.requiresAck && (
            <div className="rounded-xl border p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-medium">Acknowledged</p>
                <p className="text-2xl font-semibold tabular-nums">{ackRate(policy)}%</p>
              </div>
              <ProgressBar
                className="mt-2"
                value={ackRate(policy)}
                label={`${policy.title} acknowledgement`}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {policy.acknowledged} of {policy.assigned} employees · target {ACK_TARGET}%
              </p>
            </div>
          )}

          <DetailList
            items={[
              { label: 'Category', value: POLICY_CATEGORY_LABELS[policy.category] },
              { label: 'Owner', value: policy.owner },
              { label: 'Effective from', value: format.date(policy.effectiveFrom) },
              {
                label: 'Sign-off',
                value: policy.requiresAck ? 'Every employee acknowledges' : 'Read only',
              },
            ]}
          />

          <SheetSection title="Version history">
            <ol className="relative space-y-4 border-l pl-5">
              {policy.history.map((entry, index) => (
                <li key={entry.version} className="relative">
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-1 -left-[1.6rem] size-2.5 rounded-full ring-4 ring-card',
                      index === 0 ? 'bg-primary' : 'bg-muted-foreground/40',
                    )}
                  />
                  <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                    <span className="font-semibold tabular-nums">v{entry.version}</span>
                    <span className="text-xs text-muted-foreground">
                      {format.date(entry.effectiveFrom)}
                    </span>
                    {index === 0 && <StatusBadge tone="success" label="Current" />}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{entry.summary}</p>
                </li>
              ))}
            </ol>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
