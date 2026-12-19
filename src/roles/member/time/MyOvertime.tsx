import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock3 } from 'lucide-react';
import { useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function OvertimeScreen() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState('');
  const [reason, setReason] = useState('');
  const list = useQuery({ queryKey: [...workplaceKeys.all, 'overtime'], queryFn: () => workplaceApi.overtime(false) });
  const submit = useMutation({
    mutationFn: () =>
      workplaceApi.createOvertime({
        attendanceDate: date,
        requestedHours: Number(hours),
        reason,
      }),
    onSuccess: async () => {
      notify.success('Overtime submitted');
      setOpen(false);
      setHours('');
      setReason('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit overtime'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen
      title="My Overtime"
      description="Request overtime hours for your manager to approve."
      actions={
        <Button type="button" onClick={() => setOpen(true)}>
          Request
        </Button>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      {rows.length === 0 && !list.isLoading ? <EmptyState icon={Clock3} title="No overtime requests" /> : null}
      <ul className="divide-y rounded-xl border">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">{row.attendanceDate}</p>
              <p className="text-sm text-muted-foreground">
                {row.requestedHours} hrs · {row.reason}
              </p>
            </div>
            <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
          </li>
        ))}
      </ul>
      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title="Request overtime"
        description="Your reporting manager reviews overtime before it is approved."
        width="md"
        summary={
          <CompactSummaryCard
            icon={<Clock3 className="size-5" aria-hidden />}
            title="Overtime request"
            subtitle="Pending manager approval"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={submit.isPending || !hours} onClick={() => submit.mutate()}>
              Submit
            </Button>
          </>
        }
      >
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Hours</Label>
              <Input type="number" min="0.5" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(OvertimeScreen, 'E-22', 'My Overtime');
