import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Eye,
  FileText,
  LayoutGrid,
  List,
  MoreVertical,
  RefreshCw,
  Star,
  Users,
} from 'lucide-react';
import { useMemo, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router';

import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { atsApi, type AtsApplicant, type AtsProfile } from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { ATS_BASE, toneFor } from './AtsShell';

type DetailTab = 'Overview' | 'Interviews' | 'Documents' | 'Offer' | 'Activity';

const BOARD_STAGES = [
  'Applied',
  'Screening',
  'L1 Interview',
  'L2 Interview',
  'HR Interview',
  'Documents',
  'Offer',
] as const;

const STAGE_ACCENT: Record<string, string> = {
  Applied: 'border-t-slate-400',
  Screening: 'border-t-sky-500',
  'L1 Interview': 'border-t-violet-500',
  'L2 Interview': 'border-t-amber-500',
  'HR Interview': 'border-t-emerald-500',
  Documents: 'border-t-cyan-500',
  Offer: 'border-t-teal-500',
  Hired: 'border-t-primary',
};

const CARD_LIMIT = 4;
const ATS_CARD_DRAG = 'application/x-ats-application-id';

export default function AtsPipelinePage() {
  const client = useQueryClient();
  const [jobId, setJobId] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('Overview');
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [dragging, setDragging] = useState<AtsApplicant | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const didDragRef = useRef(false);

  const lookups = useQuery({ queryKey: ['ats', 'lookups'], queryFn: atsApi.lookups });
  const jobs = useQuery({ queryKey: ['ats', 'jobs'], queryFn: () => atsApi.jobs({ tab: 'active' }) });
  const offers = useQuery({ queryKey: ['ats', 'offers'], queryFn: atsApi.offers });
  const rows = useQuery({
    queryKey: ['ats', 'pipeline', 'applicants', jobId, sourceFilter],
    queryFn: async () =>
      (
        await atsApi.applicants({
          jobId: jobId || undefined,
          source: sourceFilter === 'All' ? undefined : sourceFilter,
          pageSize: 500,
        })
      ).items,
  });
  const profile = useQuery({
    queryKey: ['ats', 'profile', selectedId],
    queryFn: () => atsApi.profile(selectedId!),
    enabled: !!selectedId,
  });

  const move = useMutation({
    mutationFn: (input: { id: string; stage: string }) => atsApi.move(input.id, input.stage),
    onSuccess: async () => {
      notify.success('Stage updated');
      await client.invalidateQueries({ queryKey: ['ats'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const stages = useMemo(() => {
    const configured = (lookups.data?.stages ?? []).filter((stage) =>
      (BOARD_STAGES as readonly string[]).includes(stage),
    );
    return configured.length > 0 ? configured : [...BOARD_STAGES];
  }, [lookups.data?.stages]);

  const filteredRows = useMemo(() => {
    const list = rows.data ?? [];
    if (stageFilter === 'All') return list;
    return list.filter((row) => row.stage === stageFilter);
  }, [rows.data, stageFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, AtsApplicant[]>();
    for (const stage of stages) map.set(stage, []);
    for (const row of filteredRows) {
      if (!(BOARD_STAGES as readonly string[]).includes(row.stage) && row.stage !== 'Hired') continue;
      const bucket = map.get(row.stage) ?? [];
      bucket.push(row);
      map.set(row.stage, bucket);
    }
    return map;
  }, [filteredRows, stages]);

  const metrics = useMemo(() => {
    const all = rows.data ?? [];
    const total = all.length;
    const hired = all.filter((row) => row.stage === 'Hired').length;
    const rejected = all.filter((row) => row.stage === 'Rejected').length;
    const offersCount = all.filter((row) => row.stage === 'Offer').length
      || (offers.data ?? []).filter((row) => row.status === 'Released' || row.status === 'Draft' || row.status === 'Approval Pending').length;
    const inProgress = all.filter((row) => row.stage !== 'Hired' && row.stage !== 'Rejected').length;
    return { total, inProgress, offers: Math.max(offersCount, all.filter((r) => r.stage === 'Offer').length), hired, rejected };
  }, [rows.data, offers.data]);

  const selectedRow = filteredRows.find((row) => row.applicationId === selectedId)
    ?? (rows.data ?? []).find((row) => row.applicationId === selectedId);
  const next = selectedRow ? nextStage(stages, selectedRow.stage) : '';
  const draggingNext = dragging ? nextStage(stages, dragging.stage) : '';

  const endDrag = () => {
    setDragging(null);
    setOverStage(null);
  };

  const dropOnStage = (event: DragEvent, stage: string) => {
    event.preventDefault();
    const id = event.dataTransfer.getData(ATS_CARD_DRAG) || dragging?.applicationId;
    const row = (rows.data ?? []).find((item) => item.applicationId === id) ?? dragging;
    endDrag();
    if (!row || row.stage === stage) return;
    const allowed = nextStage(stages, row.stage);
    if (stage !== allowed) {
      notify.error(allowed
        ? `Only the next stage is allowed (${row.stage} → ${allowed}).`
        : `${row.stage} cannot move forward on the board.`);
      return;
    }
    move.mutate({ id: row.applicationId, stage });
  };

  return (
    <PageShell
      title="Hiring Pipeline"
      description="Drag cards to the next stage. Rejection and hold stay available from the card menu."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / Hiring Pipeline</p>}
    >
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Total Candidates" value={metrics.total} icon={<Users className="h-4 w-4" />} tone="info" />
        <MetricCard label="In Progress" value={metrics.inProgress} tone="success" />
        <MetricCard label="Offers" value={metrics.offers} tone="warning" />
        <MetricCard label="Hired" value={metrics.hired} tone="violet" />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="block text-sm">
          <span className="text-xs text-muted-foreground">Job ID</span>
          <select className="mt-1 block h-9 w-[160px] rounded-md border bg-background px-2.5 text-sm" value={jobId} onChange={(event) => setJobId(event.target.value)}>
            <option value="">All Job IDs</option>
            {(jobs.data ?? []).map((job) => (
              <option key={job.id} value={job.id}>{job.jobCode} — {job.title}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-muted-foreground">Stage</span>
          <select className="mt-1 block h-9 w-[130px] rounded-md border bg-background px-2.5 text-sm" value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}>
            <option value="All">All Stages</option>
            {stages.map((stage) => <option key={stage}>{stage}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-muted-foreground">Source</span>
          <select className="mt-1 block h-9 w-[150px] rounded-md border bg-background px-2.5 text-sm" value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}>
            <option value="All">All Sources</option>
            {(lookups.data?.sources ?? []).map((source) => <option key={source}>{source}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-xs text-muted-foreground">Assignee</span>
          <select className="mt-1 block h-9 w-[110px] rounded-md border bg-background px-2.5 text-sm" defaultValue="All" disabled>
            <option value="All">All</option>
          </select>
        </label>
        <Button variant="outline" size="icon" className="h-9 w-9" title="Refresh" onClick={() => void rows.refetch()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
        <div className="ml-auto flex h-9 items-center gap-1 rounded-md border bg-card/70 p-0.5">
          <Button
            type="button"
            size="icon"
            className="h-8 w-8"
            variant={view === 'board' ? 'default' : 'ghost'}
            title="Board view"
            aria-label="Board view"
            onClick={() => setView('board')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            className="h-8 w-8"
            variant={view === 'list' ? 'default' : 'ghost'}
            title="List view"
            aria-label="List view"
            onClick={() => setView('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {rows.isLoading ? (
        <LoadingState label="Loading pipeline…" />
      ) : view === 'board' ? (
        <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Hiring pipeline board">
          {stages.map((stage) => {
            const cards = grouped.get(stage) ?? [];
            const expanded = !!expandedStages[stage] || (!!dragging && dragging.stage === stage);
            const visible = expanded ? cards : cards.slice(0, CARD_LIMIT);
            const hidden = Math.max(0, cards.length - CARD_LIMIT);
            const droppable = !!dragging && draggingNext === stage;
            const isOver = overStage === stage && droppable;
            return (
              <section
                key={stage}
                aria-label={`${stage}: ${cards.length} candidates`}
                onDragOver={(event) => {
                  if (![...event.dataTransfer.types].includes(ATS_CARD_DRAG) && !dragging) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = droppable ? 'move' : 'none';
                  setOverStage(stage);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setOverStage((current) => (current === stage ? null : current));
                  }
                }}
                onDrop={(event) => dropOnStage(event, stage)}
                className={cn(
                  'min-w-[260px] max-w-[280px] flex-1 rounded-xl border border-t-4 bg-muted/20 p-3 transition-colors',
                  STAGE_ACCENT[stage] ?? 'border-t-primary',
                  droppable && 'border-dashed',
                  isOver && 'border-primary bg-primary/10 ring-1 ring-primary/40',
                  dragging && !droppable && dragging.stage !== stage && 'opacity-60',
                )}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{stage}</h2>
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">{cards.length}</span>
                </div>
                <div className="min-h-[8rem] space-y-2">
                  {visible.map((row) => (
                    <PipelineCard
                      key={row.applicationId}
                      row={row}
                      active={selectedId === row.applicationId}
                      dragging={dragging?.applicationId === row.applicationId}
                      onDragStart={(applicant) => {
                        didDragRef.current = true;
                        setDragging(applicant);
                      }}
                      onDragEnd={endDrag}
                      onOpen={() => {
                        if (didDragRef.current) {
                          didDragRef.current = false;
                          return;
                        }
                        setSelectedId(row.applicationId);
                        setDetailTab('Overview');
                      }}
                      onHold={() => move.mutate({ id: row.applicationId, stage: 'On Hold' })}
                      onReject={() => move.mutate({ id: row.applicationId, stage: 'Rejected' })}
                      onMove={() => {
                        const target = nextStage(stages, row.stage);
                        if (target) move.mutate({ id: row.applicationId, stage: target });
                      }}
                      canMove={!!nextStage(stages, row.stage)}
                    />
                  ))}
                  {cards.length === 0 && (
                    <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                      {droppable ? 'Drop here' : 'No candidates'}
                    </p>
                  )}
                  {!expanded && hidden > 0 && (
                    <button
                      type="button"
                      className="w-full py-1 text-center text-xs font-medium text-primary hover:underline"
                      onClick={() => setExpandedStages((prev) => ({ ...prev, [stage]: true }))}
                    >
                      + View {hidden} more
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                {['Candidate', 'Job ID', 'Experience', 'Source', 'Stage', 'Applied On'].map((head) => (
                  <th key={head} className="whitespace-nowrap px-3 py-2.5 font-medium">{head}</th>
                ))}
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.applicationId} className="border-t align-middle hover:bg-muted/20">
                  <td className="px-3 py-2">
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setSelectedId(row.applicationId)}>{row.name}</button>
                    <div className="text-xs text-muted-foreground">{row.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{row.jobCode}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{row.experienceYears != null ? `${row.experienceYears} yrs` : '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2">{row.source ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{new Date(row.appliedOn).toLocaleDateString()}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      title="View candidate"
                      aria-label="View candidate"
                      onClick={() => setSelectedId(row.applicationId)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Sheet open={!!selectedId} onOpenChange={(open) => { if (!open) setSelectedId(null); }}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Candidate Details</SheetTitle>
          </SheetHeader>
          {profile.isLoading || !profile.data ? (
            <div className="p-4"><LoadingState label="Loading candidate…" /></div>
          ) : (
            <DetailPanel
              data={profile.data}
              detailTab={detailTab}
              setDetailTab={setDetailTab}
              next={next}
              onMove={() => next && move.mutate({ id: profile.data.applicationId, stage: next })}
              moving={move.isPending}
            />
          )}
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

function PipelineCard({
  row,
  active,
  dragging,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
  onHold,
  onReject,
  canMove,
}: {
  row: AtsApplicant;
  active: boolean;
  dragging: boolean;
  onDragStart: (row: AtsApplicant) => void;
  onDragEnd: () => void;
  onOpen: () => void;
  onMove: () => void;
  onHold: () => void;
  onReject: () => void;
  canMove: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(ATS_CARD_DRAG, row.applicationId);
        event.dataTransfer.effectAllowed = 'move';
        onDragStart(row);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'relative cursor-grab rounded-lg border bg-card p-3 text-sm shadow-sm transition hover:border-primary/40 active:cursor-grabbing',
        active && 'border-primary ring-1 ring-primary/30',
        dragging && 'opacity-40',
      )}
      onClick={onOpen}
    >
      <div className="flex items-start gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
          {initials(row.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">
            {row.experienceYears != null ? `${row.experienceYears} yrs exp` : 'Experience —'}
            {row.jobCode ? ` · ${row.jobCode}` : ''}
          </div>
        </div>
        <button
          type="button"
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={(event) => { event.stopPropagation(); setMenuOpen((value) => !value); }}
          aria-label="Card actions"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-3 text-muted-foreground">
        <FileText className="h-3.5 w-3.5" />
        <CalendarDays className="h-3.5 w-3.5" />
        <span className="ml-auto text-[10px] uppercase tracking-wide">{row.source?.split(' ')[0] ?? '—'}</span>
      </div>
      {menuOpen && (
        <div
          className="absolute right-2 top-10 z-10 min-w-[140px] rounded-md border bg-popover p-1 shadow-md"
          onClick={(event) => event.stopPropagation()}
        >
          <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-muted" onClick={() => { onOpen(); setMenuOpen(false); }}>View details</button>
          <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-muted disabled:opacity-50" disabled={!canMove} onClick={() => { onMove(); setMenuOpen(false); }}>Move stage</button>
          <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-muted" onClick={() => { onHold(); setMenuOpen(false); }}>Hold</button>
          <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-xs text-destructive hover:bg-muted" onClick={() => { onReject(); setMenuOpen(false); }}>Reject</button>
        </div>
      )}
    </article>
  );
}

function DetailPanel({
  data,
  detailTab,
  setDetailTab,
  next,
  onMove,
  moving,
}: {
  data: AtsProfile;
  detailTab: DetailTab;
  setDetailTab: (tab: DetailTab) => void;
  next: string;
  onMove: () => void;
  moving: boolean;
}) {
  const pendingInterview = data.interviews.find((row) => row.status !== 'Completed' && row.status !== 'Cancelled');
  return (
    <>
      <div className="space-y-3 border-b px-4 py-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
            {initials(data.name)}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">{data.name}</h2>
            <p className="text-sm text-muted-foreground">{data.title} | {data.jobCode}</p>
            <div className="mt-1"><StatusBadge label={data.stage} tone={toneFor(data.stage)} /></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div><span className="block text-[10px] uppercase">Email</span><span className="text-foreground">{data.email}</span></div>
          <div><span className="block text-[10px] uppercase">Phone</span><span className="text-foreground">{data.phone || '—'}</span></div>
          <div><span className="block text-[10px] uppercase">Experience</span><span className="text-foreground">{data.experienceYears != null ? `${data.experienceYears} yrs` : '—'}</span></div>
          <div><span className="block text-[10px] uppercase">Location</span><span className="text-foreground">{data.location || '—'}</span></div>
        </div>
      </div>

      <div className="border-b px-4 py-3">
        <Tabs value={detailTab} onValueChange={(value) => setDetailTab(value as DetailTab)}>
          <TabsList variant="soft" className="w-full flex-wrap justify-start">
            {(['Overview', 'Interviews', 'Documents', 'Offer', 'Activity'] as DetailTab[]).map((tab) => (
              <TabsTrigger key={tab} value={tab}>{tab}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-sm">
        {detailTab === 'Overview' && (
          <>
            <section className="space-y-2 rounded-xl border p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Application Summary</h3>
              <Row label="Source" value={data.source || '—'} />
              <Row label="Applied On" value={data.timeline[0] ? new Date(data.timeline[0].at).toLocaleDateString() : '—'} />
              <Row label="Current Stage" value={data.stage} />
              <Row label="Referring Employee" value={data.referringEmployeeName || data.referringEmployeeCode || '—'} />
              <div className="flex items-center justify-between pt-1">
                <span className="text-muted-foreground">Overall Rating</span>
                <span className="inline-flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className={cn('h-3.5 w-3.5', index < 4 ? 'fill-current' : 'text-muted-foreground')} />
                  ))}
                  <span className="ml-1 text-foreground">4.0</span>
                </span>
              </div>
            </section>

            <section className="space-y-2 rounded-xl border p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next Action</h3>
              {pendingInterview ? (
                <>
                  <p className="font-medium">{pendingInterview.stage} — Feedback Pending</p>
                  <p className="text-muted-foreground">{new Date(pendingInterview.when).toLocaleString()}</p>
                  <p className="text-muted-foreground">Panel: {pendingInterview.panel || '—'}</p>
                  <Button className="mt-2" asChild>
                    <Link to={`${ATS_BASE}/interviews`}>Submit Feedback</Link>
                  </Button>
                </>
              ) : (
                <>
                  <p className="font-medium">
                    {next ? `Ready to move to ${next}` : data.stage === 'Hired' ? 'Hiring complete' : 'No pending interview'}
                  </p>
                  <p className="text-muted-foreground">
                    {data.hasResume ? 'Resume on file.' : 'Resume required before leaving screening.'}
                  </p>
                </>
              )}
            </section>
          </>
        )}

        {detailTab === 'Interviews' && (
          <ul className="space-y-2">
            {data.interviews.map((row) => (
              <li key={row.id} className="rounded-lg border px-3 py-2">
                <div className="font-medium">{row.stage}</div>
                <div className="text-muted-foreground">{new Date(row.when).toLocaleString()} · {row.status}</div>
                <div className="text-muted-foreground">Panel: {row.panel || '—'}</div>
              </li>
            ))}
            {data.interviews.length === 0 && <li className="text-muted-foreground">No interviews scheduled.</li>}
          </ul>
        )}

        {detailTab === 'Documents' && (
          <ul className="space-y-2">
            {data.documents.map((row) => (
              <li key={row.id} className="rounded-lg border px-3 py-2">{row.documentType} · {row.name || '—'} · {row.status}</li>
            ))}
            {data.documents.length === 0 && <li className="text-muted-foreground">No documents uploaded.</li>}
          </ul>
        )}

        {detailTab === 'Offer' && (
          <div className="rounded-xl border p-3">
            {data.offer ? (
              <>
                <p className="font-medium">{data.offer.status}</p>
                <p className="text-muted-foreground">CTC: {data.offer.ctc}</p>
                <p className="text-muted-foreground">Offer date: {new Date(data.offer.offerDate).toLocaleDateString()}</p>
              </>
            ) : (
              <p className="text-muted-foreground">No offer for this application.</p>
            )}
          </div>
        )}

        {detailTab === 'Activity' && (
          <ol className="space-y-2">
            {data.timeline.map((row, index) => (
              <li key={index} className="rounded-lg border px-3 py-2">
                <span className="font-medium">{row.fromStage ?? '—'} → {row.toStage}</span>
                <div className="text-muted-foreground">{new Date(row.at).toLocaleString()} {row.reason ? `· ${row.reason}` : ''}</div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
        <Button variant="outline" disabled={!next || moving} onClick={onMove}>
          Move Stage{next ? ` → ${next}` : ''}
        </Button>
        <Button variant="outline" asChild>
          <Link to={`${ATS_BASE}/interviews`}>Schedule Interview</Link>
        </Button>
        <Button asChild>
          <Link to={`${ATS_BASE}/applicants/${data.applicationId}`}>Open Profile</Link>
        </Button>
      </SheetFooter>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function nextStage(stages: string[], current: string) {
  const index = stages.findIndex((stage) => stage === current);
  return index >= 0 && index < stages.length - 1 ? stages[index + 1]! : '';
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}
