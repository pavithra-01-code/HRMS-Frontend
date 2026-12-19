import { createColumnHelper } from '@tanstack/react-table';
import {
  BellRing,
  BriefcaseBusiness,
  CircleCheck,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileText,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useId, useMemo, useState, type FormEvent } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { TONE_STYLES, type AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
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
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';
import { printStatement } from '@/utils/export/exportPdf';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';

/** Applied, screened, interviewing, offered, joined. */
type Funnel = readonly [number, number, number, number, number];

interface Req {
  id: string;
  role: string;
  level: string;
  squad: string;
  location: string;
  openings: number;
  filled: number;
  /** Annual CTC budget in lakh rupees. */
  budget: number;
  recruiter: string;
  /** yyyy-MM-dd */
  raised: string;
  /** yyyy-MM-dd */
  hireBy: string;
  funnel: Funnel;
  status: string;
}

const TODAY = '2026-10-13';
const TARGET_DAYS = 30;

const STAGES = ['Applied', 'Screened', 'Interviewing', 'Offer', 'Joined'] as const;
const STAGE_PROGRESS = [20, 40, 65, 85, 100] as const;
const STAGE_TONES: readonly AccentTone[] = ['info', 'primary', 'violet', 'warning', 'success'];

const STATUS_TONES: Record<string, StatusTone> = {
  'Awaiting finance': 'warning',
  Sourcing: 'info',
  Interviewing: 'primary',
  'Offer out': 'violet',
  'On hold': 'neutral',
  Closed: 'success',
};

const SQUAD_TONES: Record<string, AccentTone> = {
  Payments: 'primary',
  Platform: 'success',
  Mobile: 'info',
  QA: 'violet',
  Data: 'violet',
  Web: 'info',
};

const SQUADS = ['Payments', 'Platform', 'Mobile', 'QA', 'Data', 'Web'];
const LOCATIONS = ['Chennai', 'Bengaluru', 'Remote'];
const LEVELS = ['L3', 'L4', 'L5', 'L6'];
const RECRUITERS: string[] = [];

const LEVEL_MEDIAN: Record<string, number> = { L3: 22, L4: 31, L5: 45, L6: 58 };
const LOCATION_FACTOR: Record<string, number> = { Chennai: 1, Bengaluru: 1.06, Remote: 0.95 };

const CANDIDATES: string[] = [];

const INITIAL: Req[] = [];

const column = createColumnHelper<Req>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00`) - Date.parse(`${from}T00:00:00`)) / 86_400_000);

const lakhs = (value: number) => `₹ ${value} L`;

const marketOf = (level: string, location: string) =>
  Math.round((LEVEL_MEDIAN[level] ?? 30) * (LOCATION_FACTOR[location] ?? 1));

const isOpen = (req: Req) => req.status !== 'Closed';

/** Furthest stage any candidate has reached. */
function stageOf(req: Req): { label: string; progress: number; tone: AccentTone } {
  if (req.status === 'Closed') return { label: 'Filled', progress: 100, tone: 'success' };
  if (req.status === 'Awaiting finance') {
    return { label: 'Not started', progress: 4, tone: 'warning' };
  }
  let index = 0;
  req.funnel.forEach((count, at) => {
    if (count > 0) index = at;
  });
  const joined = index === STAGES.length - 1;
  return {
    label: STAGES[index] ?? 'Applied',
    progress: joined
      ? Math.round(85 + (15 * req.filled) / Math.max(1, req.openings))
      : (STAGE_PROGRESS[index] ?? 20),
    tone: STAGE_TONES[index] ?? 'primary',
  };
}

/** Candidates at the furthest stages, newest first. */
function shortlistOf(req: Req): { name: string; stage: string; tone: AccentTone }[] {
  const offset = CANDIDATES.length ? Number(req.id.slice(-2)) % CANDIDATES.length : 0;
  const people: { name: string; stage: string; tone: AccentTone }[] = [];
  for (let at = 4; at >= 1 && people.length < 5; at -= 1) {
    const here = (req.funnel[at] ?? 0) - (req.funnel[at + 1] ?? 0);
    for (let n = 0; n < here && people.length < 5; n += 1) {
      people.push({
        name: CANDIDATES[(offset + people.length) % CANDIDATES.length] ?? 'Candidate',
        stage: STAGES[at] ?? 'Screened',
        tone: STAGE_TONES[at] ?? 'primary',
      });
    }
  }
  return people;
}

function jdOf(role: string, level: string, squad: string, location: string): string[] {
  return [
    `${role} (${level}) · ${squad} squad · ${location}`,
    `Own the design and delivery of ${squad.toLowerCase()} services end to end, from RFC to production.`,
    'Pair with product and design to shape the roadmap, and mentor engineers on the squad.',
    'Write well-tested code, review pull requests and keep services observable and reliable.',
    `Must have: ${level === 'L3' ? '3+' : level === 'L4' ? '5+' : '8+'} years of hands-on engineering and strong fundamentals.`,
  ];
}

function downloadJd(req: Req) {
  printStatement({
    filename: `${req.id}-job-description.pdf`,
    title: `${req.role} · ${req.level}`,
    subtitle: `${req.id} · ${req.squad} squad · ${req.location}`,
    paragraphs: jdOf(req.role, req.level, req.squad, req.location),
    rows: [
      { label: 'Openings', value: String(req.openings) },
      { label: 'Budget (CTC)', value: lakhs(req.budget) },
      { label: 'Recruiter', value: req.recruiter },
      { label: 'Hire by', value: req.hireBy },
    ],
  });
}

function MarketCheck({
  budget,
  level,
  location,
}: {
  budget: number;
  level: string;
  location: string;
}) {
  const market = marketOf(level, location);
  const delta = market ? Math.round(((budget - market) / market) * 100) : 0;
  const below = delta < 0;
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-lg px-3 py-2 text-xs',
        below ? 'bg-warning/15 text-warning' : 'bg-success/10 text-success',
      )}
    >
      <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        Market check · Median for {level} in {location} is {lakhs(market)}.{' '}
        {below
          ? `Your budget is ${Math.abs(delta)}% below it, so offers may be declined.`
          : `Your budget is ${delta === 0 ? 'on par' : `${delta}% above`}, which is competitive.`}
      </span>
    </p>
  );
}

function BudgetCell({ req }: { req: Req }) {
  const market = marketOf(req.level, req.location);
  const delta = Math.round(((req.budget - market) / market) * 100);
  return (
    <span className="block text-[13px] whitespace-nowrap tabular-nums">
      <span className="font-medium">{lakhs(req.budget)}</span>
      <span
        className={cn(
          'ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium',
          delta < 0 ? 'bg-warning/15 text-warning' : 'bg-success/10 text-success',
        )}
      >
        {delta > 0 ? '+' : ''}
        {delta}%
      </span>
      <span className="block text-xs text-muted-foreground">Market {lakhs(market)}</span>
    </span>
  );
}

interface Draft {
  role: string;
  level: string;
  squad: string;
  location: string;
  openings: string;
  budget: string;
  hireBy: string;
  reason: string;
}

const EMPTY_DRAFT: Draft = {
  role: 'Senior Backend Engineer',
  level: 'L4',
  squad: 'Payments',
  location: 'Chennai',
  openings: '1',
  budget: '34',
  hireBy: '2026-12-15',
  reason: 'Backfill for the Payments reconciliation stream ahead of the Q4 launch.',
};

function PlainSelect({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function RequisitionForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (draft: Draft) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [preview, setPreview] = useState(false);
  const set = (key: keyof Draft) => (value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.role.trim()) {
      notify.warning('Add a role title');
      return;
    }
    onSubmit(draft);
  };

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`${id}-role`}>Role</Label>
          <Input
            id={`${id}-role`}
            value={draft.role}
            onChange={(event) => set('role')(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-level`}>Level</Label>
          <PlainSelect
            id={`${id}-level`}
            value={draft.level}
            options={LEVELS}
            onChange={set('level')}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-squad`}>Squad</Label>
          <PlainSelect
            id={`${id}-squad`}
            value={draft.squad}
            options={SQUADS}
            onChange={set('squad')}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-location`}>Location</Label>
          <PlainSelect
            id={`${id}-location`}
            value={draft.location}
            options={LOCATIONS}
            onChange={set('location')}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-openings`}>Openings</Label>
          <Input
            id={`${id}-openings`}
            type="number"
            min={1}
            max={10}
            value={draft.openings}
            onChange={(event) => set('openings')(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-budget`}>Budget per hire (₹ lakh CTC)</Label>
          <Input
            id={`${id}-budget`}
            type="number"
            min={1}
            value={draft.budget}
            onChange={(event) => set('budget')(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-hire-by`}>Hire by</Label>
          <Input
            id={`${id}-hire-by`}
            type="date"
            min={TODAY}
            value={draft.hireBy}
            onChange={(event) => set('hireBy')(event.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`${id}-reason`}>Business case</Label>
          <Textarea
            id={`${id}-reason`}
            rows={2}
            value={draft.reason}
            onChange={(event) => set('reason')(event.target.value)}
          />
        </div>
      </div>
      <MarketCheck
        budget={Number(draft.budget) || 0}
        level={draft.level}
        location={draft.location}
      />
      {preview && (
        <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-[13px]">
          <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" aria-hidden /> AI-drafted job description
          </p>
          {jdOf(draft.role || 'Role', draft.level, draft.squad, draft.location).map(
            (line, index) => (
              <p key={line} className={index === 0 ? 'font-medium' : 'text-muted-foreground'}>
                {line}
              </p>
            ),
          )}
        </div>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => setPreview((shown) => !shown)}>
          <FileText aria-hidden />
          {preview ? 'Hide JD' : 'Preview JD'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Send for approval</Button>
      </DialogFooter>
    </form>
  );
}

function PipelineSheet({
  req,
  onClose,
  onRemind,
}: {
  req: Req | undefined;
  onClose: () => void;
  onRemind: (req: Req) => void;
}) {
  const format = useFormatters();
  const stage = req ? stageOf(req) : undefined;
  const top = req ? Math.max(1, req.funnel[0]) : 1;
  const shortlist = req ? shortlistOf(req) : [];
  return (
    <SideSheet
      open={req !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={req && `${req.role} · ${req.level}`}
      description={req && `${req.id} · ${req.squad} squad · ${req.location}`}
      header={
        req && (
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex size-10 items-center justify-center rounded-xl',
                TONE_STYLES[SQUAD_TONES[req.squad] ?? 'primary'].soft,
              )}
            >
              <BriefcaseBusiness className="size-5" aria-hidden />
            </span>
            <StatusBadge label={req.status} tone={STATUS_TONES[req.status] ?? 'neutral'} />
          </div>
        )
      }
      footer={
        req && (
          <>
            {req.status === 'Awaiting finance' && (
              <Button variant="outline" onClick={() => onRemind(req)}>
                <BellRing aria-hidden /> Nudge Finance
              </Button>
            )}
            <Button
              onClick={() => {
                downloadJd(req);
                notify.success('Job description is ready to print', req.id);
              }}
            >
              <Download aria-hidden /> Download JD
            </Button>
          </>
        )
      }
    >
      {req && stage && (
        <>
          <ProgressCell
            value={stage.progress}
            label={`${req.role} pipeline`}
            fillClassName={`bg-${stage.tone}`}
          >
            <span className="block text-sm font-medium text-foreground">{stage.label}</span>
            <span className="block">
              {req.funnel[0]} applicants · {req.filled} of {req.openings} filled
            </span>
          </ProgressCell>
          <DetailList
            items={[
              { label: 'Budget (CTC)', value: lakhs(req.budget) },
              { label: 'Market median', value: lakhs(marketOf(req.level, req.location)) },
              { label: 'Recruiter', value: req.recruiter },
              { label: 'Raised', value: format.date(`${req.raised}T00:00:00`) },
              { label: 'Hire by', value: format.date(`${req.hireBy}T00:00:00`) },
              {
                label: 'Days open',
                value: isOpen(req) ? `${daysBetween(req.raised, TODAY)} days` : 'Closed',
              },
            ]}
          />
          <SheetSection title="Hiring funnel">
            <ul className="space-y-2.5">
              {STAGES.map((label, index) => {
                const count = req.funnel[index] ?? 0;
                const tone = STAGE_TONES[index] ?? 'primary';
                return (
                  <li key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{label}</span>
                      <span className="font-medium tabular-nums">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn('h-full rounded-full', TONE_STYLES[tone].solid)}
                        style={{ width: `${Math.round((count / top) * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </SheetSection>
          <SheetSection title="Shortlist">
            {shortlist.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-center text-[13px] text-muted-foreground">
                Sourcing starts once Finance approves the budget.
              </p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {shortlist.map((person) => (
                  <li
                    key={person.name}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <PersonAvatar name={person.name} size="sm" />
                      <span className="truncate text-sm font-medium">{person.name}</span>
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium',
                        TONE_STYLES[person.tone].soft,
                      )}
                    >
                      {person.stage}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}

/** M-7 · Hiring Requisitions. */
export default function HiringRequisitions() {
  const format = useFormatters();
  const [rows, setRows] = useState(INITIAL);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<Req>();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [squad, setSquad] = useState<string>();
  const [location, setLocation] = useState<string>();
  const [status, setStatus] = useState<string>();

  const remind = useCallback(
    (row: Req) => notify.success('Finance nudged', `${row.id} · ${row.role}`),
    [],
  );

  const cancel = useCallback((row: Req) => {
    setRows((current) => current.filter((item) => item.id !== row.id));
    notify.success(`${row.id} cancelled`);
  }, []);

  const submit = (draft: Draft) => {
    setRows((current) => {
      const next = Math.max(0, ...current.map((row) => Number(row.id.slice(-3)))) + 1;
      return [
        {
          id: `REQ-ENG-${String(next).padStart(3, '0')}`,
          role: draft.role.trim(),
          level: draft.level,
          squad: draft.squad,
          location: draft.location,
          openings: Math.max(1, Number(draft.openings) || 1),
          filled: 0,
          budget: Math.max(1, Number(draft.budget) || 1),
          recruiter: RECRUITERS[current.length % RECRUITERS.length] ?? 'Unassigned',
          raised: TODAY,
          hireBy: draft.hireBy || TODAY,
          funnel: [0, 0, 0, 0, 0],
          status: 'Awaiting finance',
        },
        ...current,
      ];
    });
    setCreating(false);
    notify.success(
      `${draft.role.trim()} sent for approval`,
      'Finance reviews budgets within 2 days',
    );
  };

  const open = rows.filter(isOpen);
  const positions = open.reduce((sum, row) => sum + row.openings - row.filled, 0);
  const awaiting = open.filter((row) => row.status === 'Awaiting finance').length;
  const applicants = open.reduce((sum, row) => sum + row.funnel[0], 0);
  const interviewing = open.reduce((sum, row) => sum + row.funnel[2], 0);
  const offers = open.reduce((sum, row) => sum + row.funnel[3] - row.funnel[4], 0);
  const ages = open.map((row) => daysBetween(row.raised, TODAY));
  const avgAge = ages.length
    ? Math.round(ages.reduce((sum, days) => sum + days, 0) / ages.length)
    : 0;
  const funnel = STAGES.map((_, index) =>
    open.reduce((sum, row) => sum + (row.funnel[index] ?? 0), 0),
  );

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!squad || row.squad === squad) &&
      (!location || row.location === location) &&
      (!status || row.status === status) &&
      `${row.role} ${row.id} ${row.squad} ${row.recruiter} ${row.level}`
        .toLowerCase()
        .includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('role', {
        header: 'Position',
        meta: { label: 'Position' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg',
                TONE_STYLES[SQUAD_TONES[row.original.squad] ?? 'primary'].soft,
              )}
            >
              <BriefcaseBusiness className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.role}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.id} · {row.original.level}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('squad', {
        header: 'Squad',
        meta: { label: 'Squad' },
        cell: ({ row }) => (
          <span className="text-[13px]">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                TONE_STYLES[SQUAD_TONES[row.original.squad] ?? 'primary'].soft,
              )}
            >
              {row.original.squad}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {row.original.location}
            </span>
          </span>
        ),
      }),
      column.accessor('openings', {
        header: 'Openings',
        meta: { label: 'Openings' },
        cell: ({ row }) => (
          <span className="text-[13px] tabular-nums">
            <span className="font-medium">
              {row.original.filled}/{row.original.openings}
            </span>
            <span className="block text-xs text-muted-foreground">filled</span>
          </span>
        ),
      }),
      column.accessor('budget', {
        header: 'Budget',
        meta: { label: 'Budget' },
        cell: ({ row }) => <BudgetCell req={row.original} />,
      }),
      column.accessor((row) => stageOf(row).progress, {
        id: 'pipeline',
        header: 'Pipeline',
        meta: { label: 'Pipeline', headerClassName: 'min-w-40', gridStacked: true },
        cell: ({ row }) => {
          const stage = stageOf(row.original);
          return (
            <ProgressCell
              value={stage.progress}
              label={`${row.original.role} pipeline`}
              fillClassName={`bg-${stage.tone}`}
            >
              <span className="block font-medium text-foreground">{stage.label}</span>
              <span className="block">
                {row.original.funnel[0]} applicants · {row.original.funnel[2]} interviewing
              </span>
            </ProgressCell>
          );
        },
      }),
      column.accessor('recruiter', {
        header: 'Recruiter',
        meta: { label: 'Recruiter' },
        cell: ({ getValue }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={getValue()} size="sm" />
            <span className="truncate text-[13px]">{getValue()}</span>
          </span>
        ),
      }),
      column.accessor('raised', {
        header: 'Raised',
        meta: { label: 'Raised' },
        cell: ({ row }) => {
          const days = daysBetween(row.original.raised, TODAY);
          return (
            <span className="text-[13px] whitespace-nowrap">
              {format.date(`${row.original.raised}T00:00:00`)}
              <span
                className={cn(
                  'block text-xs',
                  isOpen(row.original) && days > TARGET_DAYS * 2
                    ? 'font-medium text-warning'
                    : 'text-muted-foreground',
                )}
              >
                {isOpen(row.original) ? `${days} days open` : 'Closed'}
              </span>
            </span>
          );
        },
      }),
      column.accessor('hireBy', {
        header: 'Hire by',
        meta: { label: 'Hire by' },
        cell: ({ row }) => {
          const left = daysBetween(TODAY, row.original.hireBy);
          const open = isOpen(row.original);
          return (
            <span className="text-[13px] whitespace-nowrap">
              {format.date(`${row.original.hireBy}T00:00:00`)}
              <span
                className={cn(
                  'block text-xs',
                  open && left < 14 ? 'font-medium text-warning' : 'text-muted-foreground',
                )}
              >
                {!open ? 'Filled' : left < 0 ? `${-left} days overdue` : `in ${left} days`}
              </span>
            </span>
          );
        },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge tone={STATUS_TONES[getValue()] ?? 'neutral'} label={getValue()} />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => {
          const req = row.original;
          const actions: RowAction[] = [
            { label: 'View', icon: Eye, onSelect: () => setViewing(req) },
            {
              label: 'Download JD',
              icon: Download,
              onSelect: () => {
                downloadJd(req);
                notify.success('Job description is ready to print', req.id);
              },
            },
          ];
          if (req.status === 'Awaiting finance') {
            actions.push({ label: 'Nudge Finance', icon: BellRing, onSelect: () => remind(req) });
          }
          if (isOpen(req)) {
            actions.push({
              label: 'Cancel requisition',
              icon: CircleX,
              onSelect: () => cancel(req),
              destructive: true,
            });
          }
          return <DataTableRowActions label={req.role} actions={actions} />;
        },
      }),
    ],
    [cancel, format, remind],
  );

  return (
    <ManagerScreen
      title="Hiring requisitions"
      documentTitle="Hiring Requisitions"
      description="Request new positions for Engineering. HR runs sourcing once Finance approves the budget."
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden /> New requisition
        </Button>
      }
    >
      <StatGrid>
        <ManagerStat
          label="Open positions"
          value={String(positions)}
          footnote={`${awaiting} awaiting finance`}
          icon={BriefcaseBusiness}
        />
        <ManagerStat
          label="Applicants"
          value={String(applicants)}
          footnote={`${interviewing} in interviews`}
          icon={Users}
          tone="violet"
        />
        <ManagerStat
          label="Avg days open"
          value={`${avgAge} d`}
          footnote={`Target ${TARGET_DAYS} d`}
          icon={Clock3}
          tone={avgAge > TARGET_DAYS ? 'warning' : 'success'}
        />
        <ManagerStat
          label="Offers out"
          value={String(offers)}
          footnote="80% acceptance · last 6 months"
          icon={CircleCheck}
          tone="success"
        />
      </StatGrid>

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Hiring funnel</h2>
            <p className="text-[13px] text-muted-foreground">
              Across {open.length} open requisitions
            </p>
          </div>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {STAGES.map((label, index) => {
              const count = funnel[index] ?? 0;
              const previous = index === 0 ? undefined : funnel[index - 1];
              const tone = STAGE_TONES[index] ?? 'primary';
              return (
                <li
                  key={label}
                  className="rounded-xl border p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-muted-foreground">{label}</span>
                    <span className={cn('size-2 rounded-full', TONE_STYLES[tone].solid)} />
                  </div>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{count}</p>
                  <p className="text-xs text-muted-foreground">
                    {previous
                      ? `${Math.round((count / previous) * 100)}% from ${STAGES[index - 1]?.toLowerCase()}`
                      : 'Total in pipeline'}
                  </p>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <section className="min-w-0 space-y-3" aria-labelledby="requisitions-heading">
        <div className="space-y-0.5">
          <h2 id="requisitions-heading" className="text-base font-semibold">
            My requisitions
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Engineering · {rows.length} requisitions · click a row to see its pipeline
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => row.id}
          onRowClick={setViewing}
          empty={
            <EmptyState
              icon={BriefcaseBusiness}
              title="No requisitions match"
              description="Try another squad, location, status or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search requisitions"
                />
              }
              filters={
                <FilterPanel
                  activeCount={[squad, location, status].filter(Boolean).length}
                  onReset={() => {
                    setSquad(undefined);
                    setLocation(undefined);
                    setStatus(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Squads"
                    value={squad}
                    options={optionsOf(rows.map((row) => row.squad))}
                    onChange={setSquad}
                  />
                  <FilterSelect
                    label="Locations"
                    value={location}
                    options={optionsOf(rows.map((row) => row.location))}
                    onChange={setLocation}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={optionsOf(rows.map((row) => row.status))}
                    onChange={setStatus}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <CompactFormSheet
        open={creating}
        onOpenChange={setCreating}
        title="New requisition"
        description="Finance approves the budget, then HR starts sourcing. AI drafts the job description."
        width="2xl"
      >
        {creating ? <RequisitionForm onCancel={() => setCreating(false)} onSubmit={submit} /> : null}
      </CompactFormSheet>

      <PipelineSheet req={viewing} onClose={() => setViewing(undefined)} onRemind={remind} />
    </ManagerScreen>
  );
}
