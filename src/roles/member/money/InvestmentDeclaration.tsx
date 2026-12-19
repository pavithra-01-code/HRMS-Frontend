import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

function InvestmentScreen() {
  const queryClient = useQueryClient();
  const [regimeType, setRegimeType] = useState('Old');
  const [amount, setAmount] = useState('');
  const list = useQuery({ queryKey: [...workplaceKeys.all, 'tax'], queryFn: workplaceApi.taxDeclarations });
  const save = useMutation({
    mutationFn: () =>
      workplaceApi.saveTax({
        regimeType,
        declaredAmount: Number(amount),
        proofSubmitted: false,
      }),
    onSuccess: async () => {
      notify.success('Declaration submitted');
      setAmount('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not submit declaration'),
  });

  const rows = list.data?.items ?? [];

  return (
    <MemberScreen title="Investment Declaration" description="Declare investments for the current financial year.">
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      <div className="mb-4 grid gap-3 rounded-xl border p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Regime</Label>
          <Select value={regimeType} onValueChange={setRegimeType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Old">Old</SelectItem>
              <SelectItem value="New">New</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Declared amount</Label>
          <Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="flex items-end">
          <Button type="button" disabled={save.isPending || !amount} onClick={() => save.mutate()}>
            Submit
          </Button>
        </div>
      </div>
      {rows.length === 0 && !list.isLoading ? <EmptyState icon={Landmark} title="No declarations yet" /> : null}
      <ul className="divide-y rounded-xl border">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">FY {row.financialYear}</p>
              <p className="text-sm text-muted-foreground">
                {row.regimeType} regime · ₹ {row.declaredAmount.toLocaleString('en-IN')}
              </p>
            </div>
            <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
          </li>
        ))}
      </ul>
    </MemberScreen>
  );
}

export default memberOnly(InvestmentScreen, 'E-9', 'Investment Declaration');
