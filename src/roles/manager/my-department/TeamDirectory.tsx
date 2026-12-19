import { createColumnHelper } from '@tanstack/react-table';
import {
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  Download,
  Eye,
  Pencil,
  UserRound,
  Users,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { exportTable } from '@/roles/common/demoExport';
import { PersonDetailSheet } from '@/roles/common/PersonDetailSheet';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { DIRECTORY, type DirectoryPerson } from '../data/managerDemo';

const STATUS_TONE: Record<DirectoryPerson['status'], StatusTone> = {
  Active: 'success',
  Resigned: 'danger',
  'Notice Period': 'info',
  Probation: 'warning',
};

const column = createColumnHelper<DirectoryPerson>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

/** M-3 · Team Directory. Rendered only for the Manager role. */
const EXPORT_COLUMNS = [
  { header: 'Name', value: (row: DirectoryPerson) => row.name },
  { header: 'ID', value: (row: DirectoryPerson) => row.id },
  { header: 'Email', value: (row: DirectoryPerson) => row.email },
  { header: 'Department', value: (row: DirectoryPerson) => row.department },
  { header: 'Designation', value: (row: DirectoryPerson) => row.designation },
  { header: 'Location', value: (row: DirectoryPerson) => row.location },
  { header: 'Status', value: (row: DirectoryPerson) => row.status },
] as const;

export default function TeamDirectory() {
  const format = useFormatters();
  const [profile, setProfile] = useState<DirectoryPerson | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editComment, setEditComment] = useState('');
  const [hireOpen, setHireOpen] = useState(false);
  const [hireRole, setHireRole] = useState('');
  const [orgOpen, setOrgOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [department, setDepartment] = useState<string>();
  const [designation, setDesignation] = useState<string>();
  const [location, setLocation] = useState<string>();
  const [status, setStatus] = useState<string>();

  const needle = query.trim().toLowerCase();
  const visible = DIRECTORY.filter(
    (person) =>
      (!department || person.department === department) &&
      (!designation || person.designation === designation) &&
      (!location || person.location === location) &&
      (!status || person.status === status) &&
      `${person.name} ${person.email} ${person.id} ${person.squad} ${person.reportsTo}`
        .toLowerCase()
        .includes(needle),
  );

  const count = (value: DirectoryPerson['status']) =>
    DIRECTORY.filter((person) => person.status === value).length;

  const statusOptions: Option[] = [...new Set(DIRECTORY.map((person) => person.status))]
    .sort()
    .map((value) => ({ value, label: `${value} (${count(value)})` }));

  const view = useCallback((person: DirectoryPerson) => setProfile(person), []);
  const edit = useCallback((person: DirectoryPerson) => {
    setProfile(person);
    setEditComment('');
    setEditOpen(true);
  }, []);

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
                {row.original.email}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('id', {
        header: 'ID',
        meta: { label: 'Employee ID' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
            {getValue()}
          </span>
        ),
      }),
      column.accessor('organization', {
        header: 'Organization',
        meta: { label: 'Organization' },
        cell: ({ getValue }) => <span className="text-[13px]">{getValue()}</span>,
      }),
      column.accessor('department', {
        header: 'Department',
        meta: { label: 'Department' },
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.department}
            <span className="block text-xs text-muted-foreground">{row.original.squad} squad</span>
          </span>
        ),
      }),
      column.accessor('designation', {
        header: 'Designation',
        meta: { label: 'Designation' },
        cell: ({ getValue }) => <span className="text-[13px]">{getValue()}</span>,
      }),
      column.accessor('reportsTo', {
        header: 'Reports to',
        meta: { label: 'Reports to' },
        cell: ({ getValue }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={getValue()} size="sm" />
            <span className="truncate text-[13px]">{getValue()}</span>
          </span>
        ),
      }),
      column.accessor('location', {
        header: 'Location',
        meta: { label: 'Location' },
        cell: ({ row }) => (
          <span className="text-[13px] whitespace-nowrap">
            {row.original.location}
            <span className="block text-xs text-muted-foreground">{row.original.phone}</span>
          </span>
        ),
      }),
      column.accessor('joined', {
        header: 'Joined',
        meta: { label: 'Joined' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap">
            {format.date(`${getValue()}T00:00:00`)}
          </span>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => <StatusBadge tone={STATUS_TONE[getValue()]} label={getValue()} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.name}
            actions={[
              { label: 'View', icon: Eye, onSelect: () => view(row.original) },
              { label: 'Edit', icon: Pencil, onSelect: () => edit(row.original) },
            ]}
          />
        ),
      }),
    ],
    [edit, format, view],
  );

  return (
    <ManagerScreen
      title="Team Directory"
      description="Engineering department · 42 people across 5 squads. Salary and personal documents are hidden."
      actions={
        <>
          <Button variant="outline" onClick={() => setOrgOpen(true)}>
            Org chart
          </Button>
          <Button onClick={() => setHireOpen(true)}>Request hire</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-7">
        <ManagerStat label="Total" value="42" footnote="+0% vs last month" icon={Users} />
        <ManagerStat
          label="Active"
          value="41"
          footnote="97.6% active"
          icon={BadgeCheck}
          tone="success"
        />
        <ManagerStat label="Inactive" value="1" footnote="2.4%" icon={UserRound} tone="danger" />
        <ManagerStat
          label="On probation"
          value={String(count('Probation'))}
          footnote="This quarter"
          icon={Clock3}
          tone="warning"
        />
        <ManagerStat
          label="Joined (month)"
          value="0"
          footnote="October"
          icon={BriefcaseBusiness}
          tone="info"
        />
        <ManagerStat label="Interns" value="0" footnote="None open" icon={Users} tone="violet" />
        <ManagerStat
          label="Offer pending"
          value="0"
          footnote="None waiting"
          icon={BriefcaseBusiness}
          tone="warning"
        />
      </div>

      <section className="space-y-3" aria-labelledby="employees-heading">
        <div className="space-y-0.5">
          <h2 id="employees-heading" className="text-base font-semibold">
            Employees
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Engineering · salary stays hidden for this role
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(person) => person.id}
          onRowClick={view}
          empty={
            <EmptyState
              icon={Users}
              title="No employees match"
              description="Try another department, designation, location, status or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search employees" />
              }
              actions={
                <Button
                  variant="outline"
                  onClick={() =>
                    exportTable(
                      'engineering-directory.csv',
                      visible,
                      EXPORT_COLUMNS,
                      `${visible.length} people exported`,
                    )
                  }
                >
                  <Download aria-hidden /> Export
                </Button>
              }
              filters={
                <FilterPanel
                  activeCount={[department, designation, location, status].filter(Boolean).length}
                  onReset={() => {
                    setDepartment(undefined);
                    setDesignation(undefined);
                    setLocation(undefined);
                    setStatus(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Departments"
                    value={department}
                    options={optionsOf(DIRECTORY.map((person) => person.department))}
                    onChange={setDepartment}
                  />
                  <FilterSelect
                    label="Designations"
                    value={designation}
                    options={optionsOf(DIRECTORY.map((person) => person.designation))}
                    onChange={setDesignation}
                  />
                  <FilterSelect
                    label="Locations"
                    value={location}
                    options={optionsOf(DIRECTORY.map((person) => person.location))}
                    onChange={setLocation}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={statusOptions}
                    onChange={setStatus}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <PersonDetailSheet
        open={profile !== null && !editOpen}
        onOpenChange={(open) => !open && setProfile(null)}
        name={profile?.name}
        subtitle={profile?.designation}
        status={profile ? { label: profile.status, tone: STATUS_TONE[profile.status] } : undefined}
        items={
          profile
            ? [
                { label: 'Email', value: profile.email },
                { label: 'Employee ID', value: profile.id },
                { label: 'Organization', value: profile.organization },
                { label: 'Department', value: profile.department },
                { label: 'Squad', value: profile.squad },
                { label: 'Reports to', value: profile.reportsTo },
                { label: 'Location', value: profile.location },
                { label: 'Phone', value: profile.phone },
                {
                  label: 'Joined',
                  value: format.date(`${profile.joined}T00:00:00`),
                },
              ]
            : []
        }
        footer={
          profile && (
            <>
              <Button variant="outline" onClick={() => setProfile(null)}>
                Close
              </Button>
              <Button onClick={() => edit(profile)}>Request change</Button>
            </>
          )
        }
      />

      <CompactFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit · ${profile?.name ?? ''}`}
        description="Profile fields are maintained by HR. Add a comment and HR will follow up."
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setEditOpen(false);
                setProfile(null);
                notify.success('Change request sent to HR');
              }}
            >
              Save request
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="edit-comment">Comment for HR</Label>
          <Textarea
            id="edit-comment"
            value={editComment}
            onChange={(e) => setEditComment(e.target.value)}
            placeholder="Correct designation, location change…"
          />
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={hireOpen}
        onOpenChange={setHireOpen}
        title="Request hire"
        footer={
          <>
            <Button variant="outline" onClick={() => setHireOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setHireOpen(false);
                setHireRole('');
                notify.success('Hire request started');
              }}
            >
              Submit
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="hire-role">Role title</Label>
          <Input
            id="hire-role"
            value={hireRole}
            onChange={(e) => setHireRole(e.target.value)}
            placeholder="Senior Backend Engineer"
          />
        </div>
      </CompactFormSheet>

      <Dialog open={orgOpen} onOpenChange={setOrgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Engineering org chart</DialogTitle>
          </DialogHeader>
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            Org chart appears when team members are loaded from the directory.
          </p>
          <DialogFooter>
            <Button onClick={() => setOrgOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ManagerScreen>
  );
}
