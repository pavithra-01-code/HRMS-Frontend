import { createColumnHelper } from '@tanstack/react-table';
import {
  Download,
  Eye,
  FileText,
  LayoutGrid,
  RefreshCw,
  Server,
  Shield,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';
import { printStatement } from '@/utils/export/exportPdf';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const FEATURES = [
  'All modules',
  'AI copilot · 50k actions/mo',
  'SSO & SCIM',
  'Multi-entity payroll',
  'Audit retention 7 years',
  '24×7 support',
];

const YEAR: { label: string; amount: string }[] = [];

interface Invoice {
  id: string;
  type: 'Annual plan' | 'Seat top-up' | 'Add-on';
  period: string;
  amount: string;
  paid: string;
  status: 'Paid' | 'Due';
}

const INVOICES: Invoice[] = [];

const TYPE_OPTIONS: Option[] = ['Annual plan', 'Seat top-up', 'Add-on'].map((value) => ({
  value,
  label: value,
}));
const STATUS_OPTIONS: Option[] = ['Paid', 'Due'].map((value) => ({ value, label: value }));

function downloadInvoice(invoice: Invoice) {
  printStatement({
    filename: `${invoice.id}.pdf`,
    title: invoice.id,
    subtitle: invoice.period,
    rows: [
      { label: 'Type', value: invoice.type },
      { label: 'Amount', value: invoice.amount },
      { label: 'Paid on', value: invoice.paid },
      { label: 'Status', value: invoice.status },
    ],
  });
  notify.success(`${invoice.id} is ready to print`);
}

const column = createColumnHelper<Invoice>();

/** SA-3 Licences & billing. */
export default function LicencesAndBilling() {
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const needle = query.trim().toLowerCase();
  const visible = INVOICES.filter((invoice) => {
    if (type && invoice.type !== type) return false;
    if (status && invoice.status !== status) return false;
    return `${invoice.id} ${invoice.period} ${invoice.amount}`.toLowerCase().includes(needle);
  });

  const columns = useMemo(
    () => [
      column.accessor('id', {
        header: 'Invoice',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <span className="truncate font-medium">{row.original.id}</span>
          </span>
        ),
      }),
      column.accessor('type', { header: 'Type' }),
      column.accessor('period', { header: 'Period' }),
      column.accessor('amount', { header: 'Amount', meta: { cellClassName: 'tabular-nums' } }),
      column.accessor('paid', { header: 'Paid on' }),
      column.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={getValue() === 'Paid' ? 'success' : 'warning'} />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.id}
            actions={[
              { label: 'View', icon: Eye, onSelect: () => setViewing(row.original) },
              {
                label: 'Download PDF',
                icon: Download,
                onSelect: () => downloadInvoice(row.original),
              },
            ]}
          />
        ),
      }),
    ],
    [],
  );

  return (
    <SuperAdminScreen
      title="Licences & billing"
      description="Your plan, seat usage and invoices. Seats are counted on active employees at the end of each month."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              printStatement({
                filename: 'invoices.pdf',
                title: 'Invoices',
                subtitle: 'Aetram HRMS',
                rows: INVOICES.map((invoice) => ({
                  label: invoice.id,
                  value: `${invoice.period} · ${invoice.amount} · paid ${invoice.paid}`,
                })),
              });
              notify.success('Invoices are ready to print');
            }}
          >
            <Download />
            Download invoices
          </Button>
          <Button
            type="button"
            onClick={() => notify.info('Plan changes are reviewed with finance before they bill')}
          >
            <SlidersHorizontal />
            Change plan
          </Button>
        </>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <SectionCard
          title="Enterprise · annual"
          description="Renews 1 April 2027 · billed in INR"
          action={<StatusBadge label="Active" tone="success" />}
        >
          <div className="mb-3 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Shield className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Seats used</span>
                <span>— of —</span>
              </div>
              <ProgressBar value={0} label="Seats used" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {FEATURES.map((feature) => (
              <StatusBadge key={feature} label={feature} tone="primary" />
            ))}
          </div>
        </SectionCard>
        <SectionCard title="This year">
          <ul className="space-y-2 text-sm">
            {YEAR.map((row) => (
              <li key={row.label} className="flex justify-between gap-3">
                <span className={row.label === 'Total' ? 'font-semibold' : 'text-muted-foreground'}>
                  {row.label}
                </span>
                <span className="font-medium tabular-nums">{row.amount}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="AI actions (Oct)"
          value="12,480"
          footnote="of 50,000 included"
          icon={RefreshCw}
        />
        <SuperAdminStat
          label="Storage"
          value="182 GB"
          footnote="of 1 TB"
          icon={Server}
          tone="info"
        />
        <SuperAdminStat
          label="API calls (Oct)"
          value="1.2 M"
          footnote="No limit"
          icon={LayoutGrid}
          tone="violet"
        />
        <SuperAdminStat
          label="Next invoice"
          value="₹ 70,800"
          footnote="INV-2026-0233 · WPS add-on due"
          icon={Wallet}
          tone="success"
        />
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => row.id}
        empty={
          <EmptyState
            title="No invoices match these filters."
            description="Try another type, status, or search."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={
              <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search invoices" />
            }
            filters={
              <FilterPanel
                activeCount={Number(Boolean(type)) + Number(Boolean(status))}
                onReset={() => {
                  setType(undefined);
                  setStatus(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect label="Types" value={type} options={TYPE_OPTIONS} onChange={setType} />
                <FilterSelect
                  label="Statuses"
                  value={status}
                  options={STATUS_OPTIONS}
                  onChange={setStatus}
                />
              </FilterPanel>
            }
          />
        )}
      />

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {viewing.id}
                  <StatusBadge
                    label={viewing.status}
                    tone={viewing.status === 'Paid' ? 'success' : 'warning'}
                  />
                </DialogTitle>
                <DialogDescription>{viewing.period}</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 text-sm">
                {(
                  [
                    ['Type', viewing.type],
                    ['Amount', viewing.amount],
                    ['Paid on', viewing.paid],
                    ['Billed to', 'Aetram Group (HQ)'],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-medium tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setViewing(null)}>
                  Close
                </Button>
                <Button type="button" onClick={() => downloadInvoice(viewing)}>
                  <Download />
                  Download PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminScreen>
  );
}
