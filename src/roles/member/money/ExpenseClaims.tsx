import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Receipt } from 'lucide-react';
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
import { MemberStat } from '../components/MemberStat';

function ExpenseClaimsScreen() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const lookups = useQuery({ queryKey: [...workplaceKeys.all, 'lookups'], queryFn: workplaceApi.lookups });
  const list = useQuery({ queryKey: [...workplaceKeys.all, 'expenses'], queryFn: () => workplaceApi.expenses(false) });
  const submit = useMutation({
    mutationFn: () =>
      workplaceApi.createExpense({
        categoryId,
        expenseDate,
        amount: Number(amount),
        description,
      }),
    onSuccess: async () => {
      notify.success('Claim submitted');
      setOpen(false);
      setAmount('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit claim'),
  });

  const rows = list.data?.items ?? [];
  const pending = rows.filter((row) => row.status === 'Pending').length;

  return (
    <MemberScreen
      title="My Claims"
      description="Submit expenses and track approval."
      actions={
        <Button type="button" onClick={() => setOpen(true)}>
          <Plus />
          New claim
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <MemberStat label="Claims" value={String(rows.length)} icon={Receipt} />
        <MemberStat label="Pending" value={String(pending)} tone="warning" icon={Receipt} />
        <MemberStat
          label="Approved"
          value={String(rows.filter((row) => /approv/i.test(row.status)).length)}
          tone="success"
          icon={Receipt}
        />
      </div>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState
          icon={Receipt}
          title="No claims yet"
          description="Raise a claim after a business expense."
          action={
            <Button type="button" onClick={() => setOpen(true)}>
              <Plus />
              New claim
            </Button>
          }
        />
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.claimNumber} · {row.categoryName}
                </p>
                <p className="text-sm text-muted-foreground">
                  ₹ {row.amount.toLocaleString('en-IN')} · {row.expenseDate} · {row.description || '—'}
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
        title="New expense claim"
        description="Submit the category, date and amount. Keep the receipt for finance."
        width="lg"
        summary={
          <CompactSummaryCard
            icon={<Receipt className="size-5" aria-hidden />}
            title="Expense claim"
            subtitle="Finance may request your receipt"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={submit.isPending || !categoryId || !amount} onClick={() => submit.mutate()}>
              Submit
            </Button>
          </>
        }
      >
          <div className="grid gap-4">
            <StackField label="Category">
              <Select
                value={categoryId || '__none'}
                onValueChange={(value) => setCategoryId(value === '__none' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select…</SelectItem>
                  {(lookups.data?.expenseCategories ?? []).map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </StackField>
            <div className="grid gap-4 sm:grid-cols-2">
              <StackField label="Date">
                <Input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
              </StackField>
              <StackField label="Amount">
                <Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </StackField>
            </div>
            <StackField label="Description">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What was this expense for?"
                rows={3}
              />
            </StackField>
          </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(ExpenseClaimsScreen, 'E-10', 'My Claims');
