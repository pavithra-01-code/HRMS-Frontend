import { createColumnHelper } from '@tanstack/react-table';
import { CalendarClock, Download, Eye, MapPin, Users } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { exportTable } from '@/roles/common/demoExport';
import { PersonDetailSheet } from '@/roles/common/PersonDetailSheet';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { SQUAD, TODAY_TONE, type SquadMember, type TodayStatus } from '../components/squad';
import { TeamLeadScreen } from '../components/TeamLeadScreen';

type WorkMode = 'Office' | 'Home';

interface MemberExtra {
  team: string;
  location: string;
  /** yyyy-MM-dd */
  joined: string;
}

interface MemberRow extends SquadMember, MemberExtra {
  email: string;
  workMode: WorkMode;
}

const EXTRAS: Record<string, MemberExtra> = {};

const FALLBACK_EXTRA: MemberExtra = {
  team: '—',
  location: '—',
  joined: '',
};

const MEMBERS: MemberRow[] = SQUAD.map((member): MemberRow => ({
  ...member,
  ...(EXTRAS[member.code] ?? FALLBACK_EXTRA),
  email: `${member.name.toLowerCase().replace(/\s+/g, '.')}@aetram.com`,
  workMode: member.detail.includes('Home') ? 'Home' : 'Office',
}));

const TODAY_STATUSES: readonly TodayStatus[] = ['Present', 'Late', 'WFH', 'On leave', 'Not marked'];

const MONTH_INDEX: Record<string, number> = { Aug: 8, Sep: 9, Oct: 10, Nov: 11 };

/** "Sep 24" as a sortable number. */
function dayKey(label: string) {
  const [month = '', day = '0'] = label.split(' ');
  return (MONTH_INDEX[month] ?? 0) * 100 + Number(day);
}

const column = createColumnHelper<MemberRow>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

/** TL-3 · My Team. Rendered only for the Team Lead role. */
const EXPORT_COLUMNS = [
  { header: 'Name', value: (row: MemberRow) => row.name },
  { header: 'Code', value: (row: MemberRow) => row.code },
  { header: 'Email', value: (row: MemberRow) => row.email },
  { header: 'Role', value: (row: MemberRow) => row.role },
  { header: 'Team', value: (row: MemberRow) => row.team },
  { header: 'Today', value: (row: MemberRow) => row.today },
  { header: 'Location', value: (row: MemberRow) => row.location },
] as const;

export default function MyTeam() {
  const navigate = useNavigate();
  const format = useFormatters();
  const [profile, setProfile] = useState<MemberRow | null>(null);
  const [oneOnOne, setOneOnOne] = useState<MemberRow | null>(null);
  const [oneOnOneDate, setOneOnOneDate] = useState('2026-10-15');
  const [oneOnOneNotes, setOneOnOneNotes] = useState('');
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [team, setTeam] = useState<string>();
  const [location, setLocation] = useState<string>();
  const [workMode, setWorkMode] = useState<string>();

  const statusOptions: Option[] = TODAY_STATUSES.map((value) => ({
    value,
    label: `${value} (${MEMBERS.filter((member) => member.today === value).length})`,
  }));

  const needle = query.trim().toLowerCase();
  const visible = MEMBERS.filter(
    (member) =>
      (!status || member.today === status) &&
      (!team || member.team === team) &&
      (!location || member.location === location) &&
      (!workMode || member.workMode === workMode) &&
      `${member.name} ${member.role} ${member.code} ${member.team} ${member.email}`
        .toLowerCase()
        .includes(needle),
  );

  const openProfile = useCallback((member: MemberRow) => setProfile(member), []);
  const openOneOnOnes = useCallback(() => navigate('/performance/one-on-ones'), [navigate]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Member',
        meta: { label: 'Member' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <PersonAvatar name={row.original.name} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.code} · {row.original.email}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('role', {
        header: 'Role',
        meta: { label: 'Role' },
        cell: ({ getValue }) => <span className="text-[13px] whitespace-nowrap">{getValue()}</span>,
      }),
      column.accessor('team', {
        header: 'Team',
        meta: { label: 'Team' },
        cell: ({ getValue }) => <span className="text-[13px] whitespace-nowrap">{getValue()}</span>,
      }),
      column.accessor('today', {
        header: 'Today',
        meta: { label: 'Today' },
        cell: ({ row }) => (
          <span className="inline-flex flex-col items-start gap-1">
            <StatusBadge label={row.original.today} tone={TODAY_TONE[row.original.today]} />
            <span className="text-xs whitespace-nowrap text-muted-foreground">
              {row.original.detail}
            </span>
          </span>
        ),
      }),
      column.accessor('location', {
        header: 'Location',
        meta: { label: 'Location' },
        cell: ({ getValue }) => (
          <span className="flex items-center gap-1.5 text-[13px] whitespace-nowrap">
            <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            {getValue()}
          </span>
        ),
      }),
      column.accessor('joined', {
        header: 'Joined',
        meta: { label: 'Joined' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{format.date(`${getValue()}T00:00:00`)}</span>
        ),
      }),
      column.accessor((member) => Number.parseInt(member.leaveLeft, 10), {
        id: 'leaveLeft',
        header: 'Leave left',
        meta: { label: 'Leave left' },
        cell: ({ row }) => <span className="tabular-nums">{row.original.leaveLeft}</span>,
      }),
      column.accessor('goals', {
        header: 'Goals',
        meta: { label: 'Goals', cellClassName: 'min-w-28' },
        cell: ({ row }) => (
          <ProgressCell value={row.original.goals} label={`${row.original.name} goals`} />
        ),
      }),
      column.accessor((member) => dayKey(member.lastOneOnOne), {
        id: 'lastOneOnOne',
        header: 'Last 1:1',
        meta: { label: 'Last 1:1' },
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.lastOneOnOne}</span>,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.name}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => openProfile(row.original),
              },
              {
                label: 'Plan a 1:1',
                icon: CalendarClock,
                onSelect: () => {
                  setOneOnOne(row.original);
                  setOneOnOneNotes('');
                },
              },
            ]}
          />
        ),
      }),
    ],
    [format, openProfile],
  );

  return (
    <TeamLeadScreen
      title="My Team"
      description="Platform squad · 12 members. You see work details; salary and personal documents stay with HR."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable('platform-squad.csv', visible, EXPORT_COLUMNS, 'Team list exported')
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      <section className="space-y-3" aria-labelledby="team-members-heading">
        <div className="space-y-0.5">
          <h2 id="team-members-heading" className="text-base font-semibold">
            Members
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Today&apos;s attendance, leave balance, goal progress and 1:1s for everyone you lead
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(member) => member.code}
          onRowClick={(member) => openProfile(member)}
          empty={
            <EmptyState
              icon={Users}
              title="No members match"
              description="Try another status, team, location or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search name or role"
                />
              }
              filters={
                <FilterPanel
                  activeCount={[status, team, location, workMode].filter(Boolean).length}
                  onReset={() => {
                    setStatus(undefined);
                    setTeam(undefined);
                    setLocation(undefined);
                    setWorkMode(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={statusOptions}
                    onChange={setStatus}
                  />
                  <FilterSelect
                    label="Teams"
                    value={team}
                    options={optionsOf(MEMBERS.map((member) => member.team))}
                    onChange={setTeam}
                  />
                  <FilterSelect
                    label="Locations"
                    value={location}
                    options={optionsOf(MEMBERS.map((member) => member.location))}
                    onChange={setLocation}
                  />
                  <FilterSelect
                    label="Work modes"
                    value={workMode}
                    options={optionsOf(MEMBERS.map((member) => member.workMode))}
                    onChange={setWorkMode}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <PersonDetailSheet
        open={profile !== null}
        onOpenChange={(open) => !open && setProfile(null)}
        name={profile?.name}
        subtitle={profile ? `${profile.code} · ${profile.role}` : undefined}
        status={profile ? { label: profile.today, tone: TODAY_TONE[profile.today] } : undefined}
        items={
          profile
            ? [
                { label: 'Email', value: profile.email },
                { label: 'Team', value: profile.team },
                { label: 'Location', value: profile.location },
                { label: 'Work mode', value: profile.workMode },
                {
                  label: 'Joined',
                  value: format.date(`${profile.joined}T00:00:00`),
                },
                { label: 'Leave left', value: profile.leaveLeft },
                { label: 'Goals', value: `${profile.goals}%` },
                { label: 'Last 1:1', value: profile.lastOneOnOne },
                { label: 'Today', value: profile.detail },
              ]
            : []
        }
        footer={
          profile && (
            <>
              <Button variant="outline" onClick={() => setProfile(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setOneOnOne(profile);
                  setProfile(null);
                }}
              >
                Plan 1:1
              </Button>
            </>
          )
        }
      />

      <CompactFormSheet
        open={oneOnOne !== null}
        onOpenChange={(open) => !open && setOneOnOne(null)}
        title={`Plan 1:1 · ${oneOnOne?.name ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={openOneOnOnes}>
              Open 1:1 notes
            </Button>
            <Button
              onClick={() => {
                const name = oneOnOne?.name ?? 'Member';
                setOneOnOne(null);
                notify.success(`1:1 booked with ${name}`, oneOnOneDate);
              }}
            >
              Book 1:1
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="one-on-one-date">Date</Label>
            <Input
              id="one-on-one-date"
              type="date"
              value={oneOnOneDate}
              onChange={(e) => setOneOnOneDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="one-on-one-notes">Agenda notes</Label>
            <Textarea
              id="one-on-one-notes"
              value={oneOnOneNotes}
              onChange={(e) => setOneOnOneNotes(e.target.value)}
              placeholder="Goals, blockers, feedback…"
            />
          </div>
        </div>
      </CompactFormSheet>
    </TeamLeadScreen>
  );
}
