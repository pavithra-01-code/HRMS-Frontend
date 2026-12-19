import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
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
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type AdjustmentRow,
  type SaveAdjustment,
} from '@/services/hrms/payrollSetup';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import {
  useApproveAdjustment,
  usePayrollAccess,
  usePayrollSetupLookups,
  useSaveAdjustment,
} from '../hooks/usePayrollOps';
import { money, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<AdjustmentRow>();

function blank(): SaveAdjustment {
  const now = new Date();
  return {
    employeeId: '',
    payrollComponentId: null,
    adjustmentType: 'OneTimeEarning',
    description: '',
    amount: 0,
    targetMonth: now.getMonth() + 1,
    targetYear: now.getFullYear(),
    remarks: '',
  };
}

export default function AdjustmentsPage() {
  const [form, setForm] = useState<SaveAdjustment | null>(null);
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const lookups = usePayrollSetupLookups();
  const list = useQuery({
    queryKey: payrollSetupKeys.adjustments({}),
    queryFn: () => payrollSetupApi.adjustments({}),
  });
  const save = useSaveAdjustment();
  const approve = useApproveAdjustment();
  const show = access.data?.canViewAmounts !== false;
  const rows = list.data?.items ?? [];
  const types = lookups.data?.adjustmentTypes ?? ['OneTimeEarning', 'OneTimeDeduction'];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          !needle ||
          `${row.employeeName} ${row.adjustmentType} ${row.description}`
            .toLowerCase()
            .includes(needle),
      ),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      column.accessor('employeeName', {
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('adjustmentType', {
        header: 'Type',
        meta: { label: 'Type' },
      }),
      column.accessor('description', {
        header: 'Description',
        meta: { label: 'Description', cellClassName: 'text-muted-foreground' },
      }),
      column.accessor((row) => `${row.targetMonth}/${row.targetYear}`, {
        id: 'period',
        header: 'Period',
        meta: { label: 'Period', cellClassName: 'whitespace-nowrap' },
      }),
      column.accessor('amount', {
        header: 'Amount',
        meta: { label: 'Amount', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={payrollStatusTone(getValue())} />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) =>
          access.data?.canApprove && /pend/i.test(original.status) ? (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={approve.isPending}
                onClick={() => approve.mutate(original.id)}
              >
                Approve
              </Button>
            </div>
          ) : null,
      }),
    ],
    [access.data?.canApprove, approve, show],
  );

  return (
    <PayrollOpsShell
      title="Adjustments"
      description="One-time earnings and deductions for a target month."
      actions={
        access.data?.canCreate ? (
          <Button type="button" onClick={() => setForm(blank())}>
            <Plus />
            New adjustment
          </Button>
        ) : null
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No adjustments"
              description="Create an adjustment for the next payroll run."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
            />
          )}
        />
      )}

      <CompactFormSheet
        open={Boolean(form)}
        onOpenChange={(open) => !open && setForm(null)}
        title="New Adjustment"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button
              type="button"
              disabled={save.isPending || !form?.employeeId || !form?.description}
              onClick={async () => {
                if (!form) return;
                await save.mutateAsync(form);
                setForm(null);
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        {form ? (
          <>
            <div className="space-y-1.5">
              <Label>Employee <span className="text-destructive">*</span></Label>
              <Select
                value={form.employeeId || undefined}
                onValueChange={(employeeId) => setForm({ ...form, employeeId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {(lookups.data?.employees ?? []).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Type <span className="text-destructive">*</span></Label>
              <Select
                value={form.adjustmentType}
                onValueChange={(adjustmentType) => setForm({ ...form, adjustmentType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {types.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount <span className="text-destructive">*</span></Label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Month <span className="text-destructive">*</span></Label>
              <Input
                type="number"
                value={form.targetMonth}
                onChange={(e) => setForm({ ...form, targetMonth: Number(e.target.value) || 1 })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Year <span className="text-destructive">*</span></Label>
              <Input
                type="number"
                value={form.targetYear}
                onChange={(e) => setForm({ ...form, targetYear: Number(e.target.value) || 2026 })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description <span className="text-destructive">*</span></Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
              />
            </div>
          </>
        ) : null}
      </CompactFormSheet>
    </PayrollOpsShell>
  );
}
