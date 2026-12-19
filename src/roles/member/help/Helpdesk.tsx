import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Plus } from 'lucide-react';
import { useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function HelpdeskScreen() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('IT');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');

  const list = useQuery({ queryKey: [...workplaceKeys.all, 'tickets'], queryFn: () => workplaceApi.tickets(false) });
  const create = useMutation({
    mutationFn: () => workplaceApi.createTicket({ subject, category, priority, description }),
    onSuccess: async () => {
      notify.success('Ticket created');
      setOpen(false);
      setSubject('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not create ticket'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen
      title="My Tickets"
      description="Raise and track support tickets."
      actions={
        <Button type="button" onClick={() => setOpen(true)}>
          <Plus />
          New ticket
        </Button>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState
          icon={LifeBuoy}
          title="No tickets yet"
          description="Raise a ticket when you need IT, HR, facilities or payroll help."
          action={
            <Button type="button" onClick={() => setOpen(true)}>
              <Plus />
              New ticket
            </Button>
          }
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.ticketNumber} · {row.subject}
                </p>
                <p className="text-sm text-muted-foreground">
                  {row.category} · {row.priority}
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
        title="New ticket"
        description="Tell us what you need. IT, HR or facilities will pick it up."
        width="md"
        summary={
          <CompactSummaryCard
            icon={<LifeBuoy className="size-5" />}
            title="Helpdesk ticket"
            subtitle={`${category} · ${priority} priority`}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={create.isPending || !subject} onClick={() => create.mutate()}>
              Submit
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <StackField label="Subject">
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary of the issue"
            />
          </StackField>
          <StackField label="Category">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['IT', 'HR', 'Facilities', 'Payroll', 'Other'].map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </StackField>
          <StackField label="Priority">
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Low', 'Medium', 'High', 'Urgent'].map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </StackField>
          <StackField label="Description">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What happened, and what do you need?"
              rows={4}
            />
          </StackField>
        </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(HelpdeskScreen, 'E-17', 'My Tickets');
