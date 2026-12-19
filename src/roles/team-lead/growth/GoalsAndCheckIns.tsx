import { createColumnHelper } from '@tanstack/react-table';
import { CalendarClock, Plus, Target, TriangleAlert, Users } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressBar } from '@/components/common/ProgressBar';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { SectionCard } from '../components/SectionCard';
import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';

interface Objective {
  id: string;
  name: string;
  progress: number;
}

interface MemberGoal {
  name: string;
  code: string;
  role: string;
  team: string;
  focus: string;
  goals: number;
  completed: number;
  progress: number;
  last: string;
  next: string;
  health: string;
  tone: StatusTone;
}

const OBJECTIVES: Objective[] = [];

const CHECKINS: { name: string; when: string; label: string; tone: StatusTone }[] = [];

const MEMBERS: MemberGoal[] = [];

const HEALTH_VALUES = ['Ahead', 'On track', 'At risk', 'Needs help'] as const;

const MONTH_INDEX: Record<string, number> = { Aug: 8, Sep: 9, Oct: 10, Nov: 11 };

/** "Sep 24" (or "Today", Oct 13) as a sortable number. */
function dayKey(label: string) {
  if (label === 'Today') return 1013;
  const [month = '', day = '0'] = label.split(' ');
  return (MONTH_INDEX[month] ?? 0) * 100 + Number(day);
}

const column = createColumnHelper<MemberGoal>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

/** TL-7 · Goals & check-ins. */
export default function GoalsAndCheckIns() {
  const [objectives, setObjectives] = useState(OBJECTIVES);
  const [members, setMembers] = useState(MEMBERS);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [health, setHealth] = useState<string>();
  const [team, setTeam] = useState<string>();
  const [role, setRole] = useState<string>();
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [when, setWhen] = useState('2026-10-16');

  const healthOptions: Option[] = HEALTH_VALUES.map((value) => ({
    value,
    label: `${value} (${members.filter((member) => member.health === value).length})`,
  }));

  const needle = query.trim().toLowerCase();
  const visible = members.filter(
    (member) =>
      (!health || member.health === health) &&
      (!team || member.team === team) &&
      (!role || member.role === role) &&
      `${member.name} ${member.code} ${member.focus}`.toLowerCase().includes(needle),
  );
  const average =
    objectives.length === 0
      ? 0
      : Math.round(objectives.reduce((sum, item) => sum + item.progress, 0) / objectives.length);
  const onTrack = members.filter(
    (member) => member.health === 'On track' || member.health === 'Ahead',
  ).length;

  const checkIn = useCallback((name: string) => {
    setMembers((current) =>
      current.map((member) =>
        member.name === name
          ? { ...member, last: 'Today', health: 'On track', tone: 'success' }
          : member,
      ),
    );
    notify.success(`Check-in saved for ${name}`);
  }, []);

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
                {row.original.code} · {row.original.role}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('team', {
        header: 'Team',
        meta: { label: 'Team' },
        cell: ({ getValue }) => <span className="text-[13px] whitespace-nowrap">{getValue()}</span>,
      }),
      column.accessor('focus', {
        header: 'Focus goal',
        meta: { label: 'Focus goal' },
        enableSorting: false,
        cell: ({ getValue }) => (
          <span className="block max-w-56 truncate text-[13px]" title={getValue()}>
            {getValue()}
          </span>
        ),
      }),
      column.accessor('goals', {
        header: 'Goals',
        meta: { label: 'Goals' },
        cell: ({ row }) => (
          <span className="text-[13px] whitespace-nowrap tabular-nums">
            {row.original.completed} / {row.original.goals}
            <span className="block text-xs text-muted-foreground">done</span>
          </span>
        ),
      }),
      column.accessor('progress', {
        header: 'Progress',
        meta: { label: 'Progress', cellClassName: 'min-w-28' },
        cell: ({ row }) => (
          <ProgressCell value={row.original.progress} label={`${row.original.name} progress`} />
        ),
      }),
      column.accessor((member) => dayKey(member.last), {
        id: 'last',
        header: 'Last check-in',
        meta: { label: 'Last check-in' },
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.last}</span>,
      }),
      column.accessor((member) => dayKey(member.next), {
        id: 'next',
        header: 'Next check-in',
        meta: { label: 'Next check-in' },
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.next}</span>,
      }),
      column.accessor('health', {
        header: 'Health',
        meta: { label: 'Health' },
        cell: ({ row }) => <StatusBadge label={row.original.health} tone={row.original.tone} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <Button size="sm" onClick={() => checkIn(row.original.name)}>
            Check in
          </Button>
        ),
      }),
    ],
    [checkIn],
  );

  return (
    <TeamLeadScreen
      title="Goals & check-ins"
      description="Squad OKRs and each member’s goals for Q3 FY 2026–27."
      actions={
        <>
          <Button variant="outline" onClick={() => setScheduleOpen(true)}>
            <CalendarClock aria-hidden /> Schedule check-ins
          </Button>
          <Button onClick={() => setGoalOpen(true)}>
            <Plus aria-hidden /> Add squad goal
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <TeamLeadStat
          label="Squad OKR progress"
          value={`${average}%`}
          footnote={`${objectives.length} objectives`}
          icon={TriangleAlert}
          tone="primary"
        />
        <TeamLeadStat
          label="Members on track"
          value={`${onTrack} / ${members.length}`}
          footnote={`${members.length - onTrack} need help`}
          icon={Users}
          tone="success"
        />
        <TeamLeadStat
          label="Check-ins due"
          value={String(CHECKINS.length)}
          footnote="Next 7 days"
          icon={CalendarClock}
          tone="warning"
        />
        <TeamLeadStat
          label="Overdue check-ins"
          value="0"
          footnote="From live check-ins when available"
          icon={TriangleAlert}
          tone="danger"
        />
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard title="Squad OKRs" description="Platform squad · Q3">
          <ul className="space-y-4">
            {objectives.map((item) => (
              <li key={item.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span className="text-muted-foreground tabular-nums">{item.progress}%</span>
                </div>
                <ProgressBar value={item.progress} label={item.name} />
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="Upcoming check-ins">
          <ul className="space-y-3">
            {CHECKINS.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <PersonAvatar name={item.name} size="sm" />
                  <span>
                    <span className="block text-sm font-medium">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">{item.when}</span>
                  </span>
                </span>
                <StatusBadge label={item.label} tone={item.tone} />
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <section className="space-y-3" aria-labelledby="member-goals-heading">
        <div className="space-y-0.5">
          <h2 id="member-goals-heading" className="text-base font-semibold">
            Member goals
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Progress across all goals per member, with their focus goal and check-in dates
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(member) => member.code}
          empty={
            <EmptyState
              icon={Target}
              title="No members match"
              description="Try another health, team, role or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search members, goals"
                />
              }
              filters={
                <FilterPanel
                  activeCount={[health, team, role].filter(Boolean).length}
                  onReset={() => {
                    setHealth(undefined);
                    setTeam(undefined);
                    setRole(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Health"
                    value={health}
                    options={healthOptions}
                    onChange={setHealth}
                  />
                  <FilterSelect
                    label="Teams"
                    value={team}
                    options={optionsOf(members.map((member) => member.team))}
                    onChange={setTeam}
                  />
                  <FilterSelect
                    label="Roles"
                    value={role}
                    options={optionsOf(members.map((member) => member.role))}
                    onChange={setRole}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <CompactFormSheet
        open={goalOpen}
        onOpenChange={setGoalOpen}
        title="Add squad goal"
        footer={
          <Button
            onClick={() => {
              const name = goalName.trim();
              if (!name) {
                notify.warning('Enter a goal');
                return;
              }
              setObjectives((current) => [...current, { id: name, name, progress: 0 }]);
              setGoalName('');
              setGoalOpen(false);
              notify.success('Squad goal added');
            }}
          >
            Add goal
          </Button>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="goal-name">Goal</Label>
          <Input
            id="goal-name"
            value={goalName}
            onChange={(event) => setGoalName(event.target.value)}
            placeholder="Cut build time by 20%"
          />
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        title="Schedule check-ins"
        footer={
          <Button
            onClick={() => {
              setScheduleOpen(false);
              notify.success('Check-ins scheduled', when);
            }}
          >
            Schedule
          </Button>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="checkin-date">Next open slot</Label>
          <Input
            id="checkin-date"
            type="date"
            value={when}
            onChange={(event) => setWhen(event.target.value)}
          />
        </div>
      </CompactFormSheet>
    </TeamLeadScreen>
  );
}
