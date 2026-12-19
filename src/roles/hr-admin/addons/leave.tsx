import type { ColumnDef } from '@tanstack/react-table';
import {
  CalendarCheck,
  CalendarClock,
  CircleCheck,
  FileText,
  Hourglass,
  Layers,
  Mars,
  ScrollText,
  ShieldCheck,
  Users,
  UsersRound,
  Venus,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { CountryFlag } from '@/components/common/CountryFlag';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { ProgressCell } from '@/components/common/ProgressCell';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { CompanyLogo } from './CompanySheet';
import { AddonTable, AdminPage, CrudPage, type AddonRow } from './kit';
import { LEAVE_KINDS, parseQuota, type LeaveKey } from './leave-meta';
import { LeaveChip, LeaveTile } from './leave-shared';

const muted = <span className="text-muted-foreground">—</span>;

const optionsOf = (values: readonly string[]) =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const ELIGIBILITY_ICONS: Record<string, LucideIcon> = {
  'All employees': Users,
  'After probation': ShieldCheck,
  Women: Venus,
  Men: Mars,
  'Comp-off holders': CalendarClock,
};

interface LeaveTypeRow {
  id: string;
  kind: LeaveKey;
  category: 'Paid' | 'Unpaid';
  /** Days a year; 0 means no fixed quota. */
  quota: number;
  accrual: string;
  /** Days that roll into next year; 0 means the balance lapses. */
  carry: number;
  encash: boolean;
  notice: number;
  grace: number;
  eligibility: string;
  /** Company-wide days used and granted this year. */
  used: number;
  granted: number;
  description: boolean;
  active: boolean;
}

const LEAVE_TYPES: LeaveTypeRow[] = [];

const ACCRUAL_NOTES: Record<string, string> = {
  Monthly: 'Credited monthly',
  Yearly: 'Credited each January',
  'Per event': 'Per occasion',
  'On approval': 'Earned per extra day worked',
  'As needed': 'Unpaid, no limit',
};

const days = (value: number) => `${value} ${value === 1 ? 'day' : 'days'}`;

function utilisationFill(percent: number) {
  if (percent >= 85) return 'bg-warning';
  if (percent >= 50) return 'bg-primary';
  return 'bg-success';
}

export function LeaveTypesPage() {
  const [rows, setRows] = useState(LEAVE_TYPES);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [category, setCategory] = useState<string>();
  const [accrual, setAccrual] = useState<string>();
  const [status, setStatus] = useState<string>();

  const shown = rows.filter((row) => {
    const kind = LEAVE_KINDS[row.kind];
    const haystack = `${kind.label} ${kind.code} ${row.eligibility}`.toLowerCase();
    if (query.trim() && !haystack.includes(query.trim().toLowerCase())) return false;
    if (category && row.category !== category) return false;
    if (accrual && row.accrual !== accrual) return false;
    if (status && (status === 'Active') !== row.active) return false;
    return true;
  });

  const columns = useMemo<ColumnDef<LeaveTypeRow>[]>(() => {
    const toggle = (id: string, key: 'description' | 'active', value: boolean) => {
      setRows((current) =>
        current.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
      );
    };
    return [
      {
        id: 'type',
        accessorFn: (row) => LEAVE_KINDS[row.kind].label,
        header: 'Type',
        cell: ({ row }) => {
          const kind = LEAVE_KINDS[row.original.kind];
          return (
            <div className="flex min-w-0 items-center gap-3">
              <LeaveTile kind={kind} />
              <div className="min-w-0">
                <p className="truncate font-medium">{kind.label}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="rounded bg-muted px-1 font-mono text-[10px] font-semibold">
                    {kind.code}
                  </span>
                  <span className={cn(row.original.category === 'Unpaid' && 'text-warning')}>
                    {row.original.category}
                  </span>
                </p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'quota',
        header: 'Yearly quota',
        cell: ({ row }) => (
          <span className="block whitespace-nowrap">
            <span className="block font-semibold tabular-nums">
              {row.original.quota ? days(row.original.quota) : 'No fixed quota'}
            </span>
            <span className="block text-xs text-muted-foreground">
              {ACCRUAL_NOTES[row.original.accrual] ?? row.original.accrual}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'carry',
        header: 'Carry forward',
        cell: ({ row }) => (
          <span className="block whitespace-nowrap">
            <span className="block text-sm">
              {row.original.carry ? (
                <>
                  Up to <span className="font-semibold">{days(row.original.carry)}</span>
                </>
              ) : (
                <span className="text-muted-foreground">Lapses at year end</span>
              )}
            </span>
            {row.original.encash && (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <Wallet className="size-3" aria-hidden />
                Encashable
              </span>
            )}
          </span>
        ),
      },
      {
        accessorKey: 'notice',
        header: 'Advance notice',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
            <CalendarCheck className="size-3.5 text-muted-foreground" aria-hidden />
            {row.original.notice ? days(row.original.notice) : 'Same day'}
          </span>
        ),
      },
      {
        accessorKey: 'grace',
        header: 'Late grace',
        cell: ({ row }) =>
          row.original.grace ? (
            <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
              <Hourglass className="size-3.5 text-muted-foreground" aria-hidden />
              {days(row.original.grace)}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">None</span>
          ),
      },
      {
        accessorKey: 'eligibility',
        header: 'Eligible',
        cell: ({ row }) => {
          const Icon = ELIGIBILITY_ICONS[row.original.eligibility] ?? UsersRound;
          return (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                TONE_STYLES[toneFor(row.original.eligibility)].soft,
              )}
            >
              <Icon className="size-3" aria-hidden />
              {row.original.eligibility}
            </span>
          );
        },
      },
      {
        id: 'utilisation',
        accessorFn: (row) => (row.granted ? row.used / row.granted : 0),
        header: 'Used this year',
        cell: ({ row }) => {
          const { used, granted } = row.original;
          if (!granted) {
            return (
              <span className="text-sm whitespace-nowrap">
                <span className="font-semibold tabular-nums">{used}</span>{' '}
                <span className="text-xs text-muted-foreground">days taken</span>
              </span>
            );
          }
          const percent = (used / granted) * 100;
          return (
            <ProgressCell
              value={percent}
              label={`${LEAVE_KINDS[row.original.kind].label} ${used} of ${granted} days used`}
              fillClassName={utilisationFill(percent)}
            >
              <span className="block whitespace-nowrap tabular-nums">
                <span className="font-semibold text-foreground">{used}</span> of {granted}
              </span>
              <span className="block">days used</span>
            </ProgressCell>
          );
        },
      },
      {
        accessorKey: 'description',
        header: 'Reason required',
        cell: ({ row }) => (
          <Switch
            checked={row.original.description}
            onCheckedChange={(checked) => {
              toggle(row.original.id, 'description', checked);
              notify.success(`${LEAVE_KINDS[row.original.kind].label} updated`);
            }}
            aria-label={`${LEAVE_KINDS[row.original.kind].label} description required`}
          />
        ),
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <Switch
              checked={row.original.active}
              onCheckedChange={(checked) => {
                toggle(row.original.id, 'active', checked);
                notify.success(
                  `${LEAVE_KINDS[row.original.kind].label} ${checked ? 'turned on' : 'turned off'}`,
                );
              }}
              aria-label={`${LEAVE_KINDS[row.original.kind].label} active`}
            />
            <StatusBadge
              label={row.original.active ? 'Active' : 'Off'}
              tone={row.original.active ? 'success' : 'neutral'}
            />
          </span>
        ),
      },
    ];
  }, []);

  const active = rows.filter((row) => row.active).length;
  const paid = rows.filter((row) => row.category === 'Paid').length;
  const used = rows.reduce((sum, row) => sum + row.used, 0);
  const reasons = rows.filter((row) => row.description).length;

  return (
    <AdminPage
      title="Leave Types"
      description="Quota, accrual, carry forward, notice and late grace for each leave type."
    >
      <StatGrid>
        <KpiCard
          label="Active types"
          value={String(active)}
          suffix={`/ ${rows.length}`}
          icon={Layers}
          tone="primary"
        />
        <KpiCard label="Paid types" value={String(paid)} icon={Wallet} tone="success" />
        <KpiCard
          label="Days used this year"
          value={used.toLocaleString('en-IN')}
          icon={CalendarCheck}
          tone="info"
        />
        <KpiCard label="Need a reason" value={String(reasons)} icon={FileText} tone="violet" />
      </StatGrid>
      <AddonTable
        data={shown}
        columns={columns}
        getRowId={(row) => row.id}
        onSearch={setQuery}
        searchKey={searchKey}
        searchPlaceholder="Search leave types"
        filters={
          <FilterPanel
            activeCount={[category, accrual, status].filter(Boolean).length}
            onReset={() => {
              setCategory(undefined);
              setAccrual(undefined);
              setStatus(undefined);
              setQuery('');
              setSearchKey((key) => key + 1);
            }}
          >
            <FilterSelect
              label="Categories"
              value={category}
              options={optionsOf(rows.map((row) => row.category))}
              onChange={setCategory}
            />
            <FilterSelect
              label="Accruals"
              value={accrual}
              options={optionsOf(rows.map((row) => row.accrual))}
              onChange={setAccrual}
            />
            <FilterSelect
              label="Statuses"
              value={status}
              options={optionsOf(['Active', 'Inactive'])}
              onChange={setStatus}
            />
          </FilterPanel>
        }
      />
    </AdminPage>
  );
}

const POLICY_COMPANIES = ['Aetram Infotech', 'Aetram Trades', 'Aetram Business Solutions'];

const POLICIES: AddonRow[] = [];

const count = (value: string | undefined) => Number(value ?? 0) || 0;

const totalDays = (quota: string | undefined) =>
  parseQuota(quota ?? '').reduce((sum, item) => sum + item.days, 0);

function formatDate(iso: string | undefined) {
  const [year, month, day] = (iso ?? '').split('-').map(Number);
  if (!year || !month || !day) return iso ?? '';
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function Enrolment({ row }: { row: AddonRow }) {
  const enrolled = count(row.enrolled);
  const eligible = count(row.eligible);
  if (!eligible) return <span className="text-xs text-muted-foreground">Not rolled out</span>;
  const percent = (enrolled / eligible) * 100;
  const pending = eligible - enrolled;
  return (
    <ProgressCell
      value={percent}
      label={`${row.name ?? 'Policy'} ${enrolled} of ${eligible} enrolled`}
      fillClassName={percent >= 100 ? 'bg-success' : percent >= 75 ? 'bg-primary' : 'bg-warning'}
    >
      <span className="block whitespace-nowrap tabular-nums">
        <span className="font-semibold text-foreground">{enrolled}</span> of {eligible} enrolled
      </span>
      <span className={cn('block', pending > 0 ? 'text-warning' : 'text-success')}>
        {pending > 0 ? `${pending} pending` : 'Everyone enrolled'}
      </span>
    </ProgressCell>
  );
}

export function LeavePoliciesPage() {
  return (
    <CrudPage
      title="Leave Policies"
      description="Which leave types a company uses, and the yearly quota."
      addLabel="Add policy"
      summary={(rows) => {
        const live = rows.filter((row) => row.active === 'Yes');
        const covered = rows.reduce((sum, row) => sum + count(row.enrolled), 0);
        const pending = rows.reduce(
          (sum, row) => sum + Math.max(0, count(row.eligible) - count(row.enrolled)),
          0,
        );
        const average = live.length
          ? Math.round(live.reduce((sum, row) => sum + totalDays(row.quota), 0) / live.length)
          : 0;
        return (
          <StatGrid>
            <KpiCard
              label="Active policies"
              value={String(live.length)}
              suffix={`/ ${rows.length}`}
              icon={ScrollText}
              tone="primary"
            />
            <KpiCard
              label="Employees covered"
              value={String(covered)}
              icon={Users}
              tone="success"
            />
            <KpiCard
              label="Pending enrolment"
              value={String(pending)}
              icon={Hourglass}
              tone="warning"
            />
            <KpiCard
              label="Avg days a year"
              value={String(average)}
              icon={CircleCheck}
              tone="info"
            />
          </StatGrid>
        );
      }}
      columns={[
        {
          key: 'name',
          label: 'Policy',
          cell: (row) => (
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-lg',
                  TONE_STYLES[toneFor(row.name ?? '')].soft,
                )}
              >
                <ScrollText className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium">{row.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[row.version, row.cycle && row.cycle !== '—' && `${row.cycle} cycle`]
                    .filter(Boolean)
                    .join(' · ') || 'New policy'}
                </p>
              </div>
            </div>
          ),
        },
        {
          key: 'company',
          label: 'Company',
          cell: (row) => (
            <div className="flex min-w-0 items-center gap-2">
              <CompanyLogo
                row={{ id: row.id, name: row.company ?? '', logo: 'aetram' }}
                className="size-7 rounded-md p-0.5"
              />
              <div className="min-w-0">
                <p className="truncate text-sm">{row.company}</p>
                {row.country && row.country !== '—' && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CountryFlag country={row.country} className="h-2.5 w-3.5" />
                    {row.country}
                  </p>
                )}
              </div>
            </div>
          ),
        },
        {
          key: 'quota',
          label: 'Yearly quota',
          stacked: true,
          sortValue: (row) => totalDays(row.quota),
          cell: (row) => {
            const items = parseQuota(row.quota ?? '');
            if (!items.length) return muted;
            return (
              <div className="space-y-1">
                <div className="flex max-w-64 flex-wrap gap-1">
                  {items.map((item) => (
                    <LeaveChip key={item.name} kind={item.kind} name={item.name} days={item.days} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">
                    {totalDays(row.quota)}
                  </span>{' '}
                  days a year
                </p>
              </div>
            );
          },
        },
        {
          key: 'enrolled',
          label: 'Enrolment',
          sortValue: (row) =>
            count(row.eligible) ? count(row.enrolled) / count(row.eligible) : -1,
          cell: (row) => <Enrolment row={row} />,
        },
        {
          key: 'probation',
          label: 'Accrual starts',
          cell: (row) =>
            row.probation && row.probation !== '—' ? (
              <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
                {row.probation === 'From day one' ? (
                  <CircleCheck className="size-3.5 text-success" aria-hidden />
                ) : (
                  <ShieldCheck className="size-3.5 text-info" aria-hidden />
                )}
                {row.probation}
              </span>
            ) : (
              muted
            ),
        },
        {
          key: 'sandwich',
          label: 'Sandwich rule',
          cell: (row) =>
            row.sandwich === 'Yes' || row.sandwich === 'No' ? (
              <StatusBadge
                label={row.sandwich === 'Yes' ? 'Applies' : 'Off'}
                tone={row.sandwich === 'Yes' ? 'info' : 'neutral'}
              />
            ) : (
              muted
            ),
        },
        {
          key: 'effective',
          label: 'Effective from',
          sortValue: (row) => row.effective ?? '',
          cell: (row) =>
            row.effective && row.effective !== '—' ? (
              <span className="text-sm whitespace-nowrap tabular-nums">
                {formatDate(row.effective)}
              </span>
            ) : (
              muted
            ),
        },
        { key: 'active', label: 'Active' },
      ]}
      fields={[
        { name: 'name', label: 'Policy' },
        { name: 'company', label: 'Company', options: POLICY_COMPANIES },
        { name: 'country', label: 'Country', options: ['India', 'United Arab Emirates'] },
        { name: 'cycle', label: 'Leave year', options: ['Jan – Dec', 'Apr – Mar'] },
        {
          name: 'quota',
          label: 'Yearly quota',
          placeholder: 'Casual 8 · Sick 8 · Earned 18',
        },
        {
          name: 'probation',
          label: 'Accrual starts',
          options: ['After probation', 'From day one'],
        },
        { name: 'sandwich', label: 'Sandwich rule', options: ['Yes', 'No'] },
        { name: 'active', label: 'Active', options: ['Yes', 'No'] },
      ]}
      filterBy={[
        { key: 'company', label: 'Companies', options: optionsOf(POLICY_COMPANIES) },
        {
          key: 'country',
          label: 'Countries',
          options: optionsOf(['India', 'United Arab Emirates']),
        },
        {
          key: 'active',
          label: 'Statuses',
          options: [
            { value: 'Yes', label: 'Active' },
            { value: 'No', label: 'Inactive' },
          ],
        },
      ]}
      searchKeys={['country', 'cycle', 'version']}
      searchPlaceholder="Search policies"
      initial={POLICIES}
    />
  );
}

export { LeaveBalanceImportPage } from './leave-balances';
