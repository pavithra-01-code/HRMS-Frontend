import { createColumnHelper } from '@tanstack/react-table';
import { Pencil, Plus, TrendingUp, TriangleAlert, Users, Wallet } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { DetailList } from '@/components/common/DetailList';
import { SideSheet } from '@/components/common/SideSheet';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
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
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';

interface Proposal {
  id: string;
  name: string;
  code: string;
  team: string;
  type: string;
  change: string;
  rating: number;
  current: string;
  proposed: string;
  increase: string;
  above: boolean;
  proposedBy: string;
  /** yyyy-MM-dd */
  submitted: string;
  approved?: boolean;
}

const INITIAL: Proposal[] = [];

const column = createColumnHelper<Proposal>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const bandOf = (row: Proposal) => (row.above ? 'Above band' : 'In band');
const statusOf = (row: Proposal) => (row.approved ? 'Approved' : 'Pending');

/** M-11 · Promotion Proposals. */
export default function PromotionProposals() {
  const format = useFormatters();
  const [rows, setRows] = useState(INITIAL);
  const [sent, setSent] = useState(false);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState<string>();
  const [team, setTeam] = useState<string>();
  const [band, setBand] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [viewing, setViewing] = useState<Proposal | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editProposed, setEditProposed] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftType, setDraftType] = useState('Increment');

  const approve = useCallback((row: Proposal) => {
    setRows((current) =>
      current.map((item) => (item.id === row.id ? { ...item, approved: true } : item)),
    );
    notify.success(`${row.name} approved`);
  }, []);

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!type || row.type === type) &&
      (!team || row.team === team) &&
      (!band || bandOf(row) === band) &&
      (!status || statusOf(row) === status) &&
      `${row.name} ${row.code} ${row.team} ${row.change} ${row.proposedBy}`
        .toLowerCase()
        .includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Employee',
        meta: { label: 'Employee' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <PersonAvatar name={row.original.name} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.code} · {row.original.team}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('type', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.type}
            <span className="block text-xs text-muted-foreground">{row.original.change}</span>
          </span>
        ),
      }),
      column.accessor('rating', {
        header: 'Rating',
        meta: { label: 'Rating' },
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()} / 5</span>,
      }),
      column.accessor('proposed', {
        header: 'Current → proposed',
        meta: { label: 'Current → proposed' },
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-[13px] whitespace-nowrap tabular-nums">
            {row.original.current} → {row.original.proposed}
          </span>
        ),
      }),
      column.accessor((row) => Number.parseFloat(row.increase), {
        id: 'increase',
        header: 'Increase',
        meta: { label: 'Increase' },
        cell: ({ row }) => (
          <span className="text-[13px] font-medium tabular-nums">{row.original.increase}</span>
        ),
      }),
      column.accessor(bandOf, {
        id: 'band',
        header: 'Band check',
        meta: { label: 'Band check' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.above ? 'warning' : 'success'}
            label={bandOf(row.original)}
          />
        ),
      }),
      column.accessor('proposedBy', {
        header: 'Proposed by',
        meta: { label: 'Proposed by' },
        cell: ({ row }) => (
          <span className="text-[13px] whitespace-nowrap">
            {row.original.proposedBy}
            <span className="block text-xs text-muted-foreground">
              {format.date(`${row.original.submitted}T00:00:00`)}
            </span>
          </span>
        ),
      }),
      column.accessor(statusOf, {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.approved ? 'success' : 'neutral'}
            label={statusOf(row.original)}
          />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            <Button
              size="icon-sm"
              variant="outline"
              title="Edit"
              aria-label="Edit"
              onClick={() => {
                setViewing(row.original);
                setEditProposed(row.original.proposed);
                setEditOpen(true);
              }}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              size="sm"
              disabled={row.original.approved}
              onClick={() => approve(row.original)}
            >
              {row.original.approved ? 'Approved' : 'Approve'}
            </Button>
          </div>
        ),
      }),
    ],
    [approve, format],
  );

  return (
    <ManagerScreen
      title="Promotion & increment proposals"
      documentTitle="Promotion Proposals"
      description="Proposals from your Team Leads for the October cycle. HR checks pay bands and budget before final sign-off."
      actions={
        <>
          <Button variant="outline" onClick={() => setAddOpen(true)}>
            <Plus aria-hidden /> Add proposal
          </Button>
          <Button
            disabled={sent}
            onClick={() => {
              setSent(true);
              notify.success('Proposals sent to HR');
            }}
          >
            Send to HR
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <ManagerStat
          label="Proposals"
          value={String(rows.length)}
          footnote="5 increments, 3 promotions"
          icon={Users}
        />
        <ManagerStat
          label="Increment budget"
          value="₹ 18.0 L"
          footnote="Used ₹ 14.6 L (81%)"
          icon={Wallet}
          tone="info"
        />
        <ManagerStat
          label="Average increase"
          value="11.4%"
          footnote="Guide 10–12%"
          icon={TrendingUp}
          tone="success"
        />
        <ManagerStat
          label="Above band"
          value={String(rows.filter((row) => row.above).length)}
          footnote="Needs HR exception"
          icon={TriangleAlert}
          tone="warning"
        />
      </div>
      <section className="space-y-3" aria-labelledby="proposals-heading">
        <div className="space-y-0.5">
          <h2 id="proposals-heading" className="text-base font-semibold">
            Proposals
          </h2>
          <p className="text-[13px] text-muted-foreground">Oct 2026 cycle · Engineering</p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => row.id}
          onRowClick={(row) => setViewing(row)}
          empty={
            <EmptyState
              icon={TrendingUp}
              title="No proposals match"
              description="Try another type, team, band check or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search proposals" />
              }
              filters={
                <FilterPanel
                  activeCount={[type, team, band, status].filter(Boolean).length}
                  onReset={() => {
                    setType(undefined);
                    setTeam(undefined);
                    setBand(undefined);
                    setStatus(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Types"
                    value={type}
                    options={optionsOf(rows.map((row) => row.type))}
                    onChange={setType}
                  />
                  <FilterSelect
                    label="Teams"
                    value={team}
                    options={optionsOf(rows.map((row) => row.team))}
                    onChange={setTeam}
                  />
                  <FilterSelect
                    label="Band checks"
                    value={band}
                    options={optionsOf(rows.map(bandOf))}
                    onChange={setBand}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={optionsOf(rows.map(statusOf))}
                    onChange={setStatus}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <SideSheet
        open={viewing !== null && !editOpen}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.name}
        description={viewing && `${viewing.type} · ${viewing.team}`}
      >
        {viewing && (
          <DetailList
            items={[
              { label: 'Change', value: viewing.change },
              { label: 'Rating', value: `${viewing.rating} / 5` },
              { label: 'Current CTC', value: viewing.current },
              { label: 'Proposed CTC', value: viewing.proposed },
              { label: 'Increase', value: viewing.increase },
              { label: 'Band check', value: bandOf(viewing) },
              { label: 'Proposed by', value: viewing.proposedBy },
              {
                label: 'Submitted',
                value: format.date(`${viewing.submitted}T00:00:00`),
              },
              { label: 'Status', value: statusOf(viewing) },
            ]}
          />
        )}
      </SideSheet>

      <CompactFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit proposed CTC · ${viewing?.name ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!viewing) return;
                const id = viewing.id;
                setRows((current) =>
                  current.map((item) =>
                    item.id === id ? { ...item, proposed: editProposed } : item,
                  ),
                );
                setEditOpen(false);
                setViewing(null);
                notify.success('Proposal updated');
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="proposed-ctc">Proposed CTC</Label>
          <Input
            id="proposed-ctc"
            value={editProposed}
            onChange={(e) => setEditProposed(e.target.value)}
          />
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add proposal"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const name = draftName.trim() || 'New proposal';
                setRows((current) => [
                  {
                    id: `p${current.length + 1}`,
                    name,
                    code: 'ATM-IT000',
                    team: 'Platform',
                    type: draftType,
                    change: 'Engineer',
                    rating: 3,
                    current: '₹ 14 L',
                    proposed: '₹ 15.4 L',
                    increase: '10%',
                    above: false,
                    proposedBy: 'Hari Prakash K',
                    submitted: '2026-10-13',
                  },
                  ...current,
                ]);
                setDraftName('');
                setAddOpen(false);
                notify.success('Draft proposal added');
              }}
            >
              Add draft
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="draft-name">Employee name</Label>
            <Input
              id="draft-name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={draftType} onValueChange={setDraftType}>
              <SelectTrigger aria-label="Proposal type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Increment', 'Promotion'].map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CompactFormSheet>
    </ManagerScreen>
  );
}
