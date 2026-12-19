import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Target } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function GoalsScreen() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [weight, setWeight] = useState('10');

  const list = useQuery({ queryKey: [...workplaceKeys.all, 'goals'], queryFn: () => workplaceApi.goals(false) });
  const save = useMutation({
    mutationFn: () =>
      workplaceApi.saveGoal(null, {
        title,
        description,
        targetDate,
        weight: Number(weight),
        progressPercent: 0,
        status: 'InProgress',
      }),
    onSuccess: async () => {
      notify.success('Goal added');
      setOpen(false);
      setTitle('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save goal'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen
      title="My Performance"
      description="Goals and progress for this review cycle."
      actions={
        <Button type="button" onClick={() => setOpen(true)}>
          <Plus />
          Add goal
        </Button>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState
          icon={Target}
          title="No goals yet"
          description="Add a goal to start tracking this review cycle."
          action={
            <Button type="button" onClick={() => setOpen(true)}>
              <Plus />
              Add goal
            </Button>
          }
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{row.title}</p>
                <p className="text-sm text-muted-foreground">
                  {row.progressPercent}% · Weight {row.weight} · Due {row.targetDate}
                </p>
              </div>
              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
            </li>
          ))}
        </ul>
      )}
      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title="New Goal"
        description="Set a title, due date and weight for this review cycle."
        summary={<CompactSummaryCard icon={<Target className="size-5" />} title="Performance goal" subtitle="My goals & reviews" />}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" disabled={save.isPending || !title} onClick={() => save.mutate()}>Save Changes</Button>
          </>
        }
      >
        <StackField label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What will you deliver?" />
        </StackField>
        <StackField label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="How will success be measured?" rows={4} />
        </StackField>
        <StackField label="Target date">
          <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </StackField>
        <StackField label="Weight" hint="Share of this cycle, typically 10–40.">
          <Input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </StackField>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(GoalsScreen, 'E-14', 'My Performance');
