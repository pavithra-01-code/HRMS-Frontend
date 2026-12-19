import { Check, Clock, X } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { formatTimeAgo } from '@/utils/date/formatDate';

import { APPROVAL_TYPE_META, type DueBucket } from '../constants/approvals.constants';
import type { ApprovalItem } from '../types/approvals.types';

interface ApprovalItemRowProps {
  item: ApprovalItem;
  bucket: DueBucket;
  pending: boolean;
  onApprove: () => void;
  onReject: () => void;
}

export function ApprovalItemRow({
  item,
  bucket,
  pending,
  onApprove,
  onReject,
}: ApprovalItemRowProps) {
  const format = useFormatters();
  const meta = APPROVAL_TYPE_META[item.type];
  const Icon = meta.icon;

  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/30 md:flex-row md:items-center md:gap-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg',
            TONE_STYLES[meta.tone].soft,
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-semibold">{item.title}</p>
            <StatusBadge tone={meta.tone} label={meta.label} dot={false} className="h-5 px-2" />
            <span className="text-xs text-muted-foreground">Level {item.level}</span>
          </div>
          <p className="line-clamp-2 text-[13px] text-muted-foreground">{item.summary}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
            <span className="flex min-w-0 items-center gap-2">
              <PreviewableEmployeeAvatar
                name={item.requester.fullName}
                src={item.requester.avatarUrl}
                size="sm"
                className="size-6"
                employee={item.requester}
                designation={item.requester.designation}
              />
              <span className="truncate">
                <span className="font-medium text-foreground">{item.requester.fullName}</span> ·{' '}
                {item.requester.designation}
              </span>
            </span>
            <span>Submitted {formatTimeAgo(item.submittedAt)}</span>
            <span
              className={cn(
                'flex items-center gap-1',
                bucket === 'OVERDUE' && 'font-medium text-destructive',
              )}
            >
              <Clock className="size-3.5" aria-hidden />
              Due {format.date(item.dueAt)}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 md:shrink-0">
        {item.amount !== undefined && (
          <span className="mr-auto text-sm font-semibold tabular-nums md:mr-2">
            {format.currency(item.amount)}
          </span>
        )}
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          disabled={pending}
          onClick={onReject}
        >
          <X aria-hidden /> Reject
        </Button>
        <Button size="sm" disabled={pending} onClick={onApprove}>
          <Check aria-hidden /> Approve
        </Button>
      </div>
    </li>
  );
}
