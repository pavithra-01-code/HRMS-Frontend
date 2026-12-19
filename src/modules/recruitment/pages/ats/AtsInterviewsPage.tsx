import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, Clock3, Eye, MessageSquareText, Pencil, RotateCcw, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { atsApi, type AtsInterview } from '@/services/hrms/ats';
import { emptyDirectoryQuery, employeesApi } from '@/services/hrms/employees';
import { notify } from '@/services/notification/toast.service';

import { toneFor } from './AtsShell';
import { AtsPanelMemberPicker, type PanelMemberOption } from './AtsPanelMemberPicker';

type TabKey = 'schedule' | 'pending' | 'completed' | 'panel';
type DrawerTab = 'Interview Details' | 'Panel Member';

const RATING_OPTIONS = [
  { value: '5', label: '5 - Excellent' },
  { value: '4', label: '4 - Good' },
  { value: '3', label: '3 - Average' },
  { value: '2', label: '2 - Below average' },
  { value: '1', label: '1 - Poor' },
];
const RECOMMENDATION_OPTIONS = ['Proceed', 'Hold', 'Reject'];
const EMPTY_FEEDBACK = {
  rating: '4',
  feedback: '',
  strengths: '',
  weaknesses: '',
  recommendation: 'Proceed',
};

const emptyForm = {
  applicationId: '',
  stage: 'L1 Interview',
  mode: 'Virtual',
  date: '',
  time: '11:00',
  panelEmployeeIds: [] as string[],
  meetingLink: '',
  instructions: '',
  notifyCandidate: true,
  personalEmail: '',
};

export default function AtsInterviewsPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as TabKey) || 'schedule') as TabKey;
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('Interview Details');
  const [viewRow, setViewRow] = useState<AtsInterview | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [feedbackId, setFeedbackId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState(EMPTY_FEEDBACK);

  const rows = useQuery({ queryKey: ['ats', 'interviews'], queryFn: atsApi.interviews });
  const applicants = useQuery({
    queryKey: ['ats', 'applicants', 'for-interviews'],
    queryFn: async () => (await atsApi.applicants({ pageSize: 300 })).items,
  });
  const jobs = useQuery({ queryKey: ['ats', 'jobs', 'active'], queryFn: () => atsApi.jobs({ tab: 'active' }) });
  const employees = useQuery({
    queryKey: ['ats', 'interviews', 'panel-employees'],
    queryFn: async () => (await employeesApi.list({ ...emptyDirectoryQuery(), pageNumber: 1, pageSize: 200 })).items,
    enabled: open,
  });

  // Employee directory, plus any panelists already on existing interviews (so editing keeps their chips).
  const panelMemberOptions = useMemo(() => {
    const map = new Map<string, PanelMemberOption>();
    for (const row of rows.data ?? []) {
      for (const member of row.panelMembers ?? []) {
        if (!map.has(member.employeeId)) map.set(member.employeeId, { id: member.employeeId, name: member.name, email: null });
      }
    }
    for (const emp of employees.data ?? []) {
      map.set(emp.id, { id: emp.id, name: emp.fullName, email: emp.officialEmail });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [employees.data, rows.data]);

  const panelNamesFor = (ids: string[]) => ids
    .map((id) => panelMemberOptions.find((option) => option.id === id)?.name)
    .filter((name): name is string => !!name)
    .join(', ');

  const list = rows.data ?? [];
  const metrics = useMemo(() => ({
    scheduled: list.filter((row) => row.status === 'Scheduled').length,
    completed: list.filter((row) => row.status === 'Completed').length,
    pending: list.filter((row) => row.status !== 'Completed' && row.status !== 'Cancelled').length,
    overdue: list.filter((row) => row.feedbackOverdue || row.status === 'Overdue').length,
  }), [list]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return list.filter((row) => {
      if (tab === 'pending' && (row.status === 'Completed' || row.status === 'Cancelled')) return false;
      if (tab === 'completed' && row.status !== 'Completed') return false;
      if (jobFilter !== 'All' && row.jobCode !== jobFilter) return false;
      if (stageFilter !== 'All' && row.stage !== stageFilter) return false;
      if (modeFilter !== 'All' && (row.mode ?? '') !== modeFilter) return false;
      if (fromDate && new Date(row.when).getTime() < new Date(fromDate).getTime()) return false;
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(row.when).getTime() > end.getTime()) return false;
      }
      if (!needle) return true;
      return (
        row.candidate.toLowerCase().includes(needle)
        || (row.email ?? '').toLowerCase().includes(needle)
        || (row.jobCode ?? '').toLowerCase().includes(needle)
        || row.stage.toLowerCase().includes(needle)
        || (row.panel ?? '').toLowerCase().includes(needle)
      );
    });
  }, [list, tab, search, jobFilter, stageFilter, modeFilter, fromDate, toDate]);

  const selectedApplicant = (applicants.data ?? []).find((row) => row.applicationId === form.applicationId);

  const schedule = useMutation({
    mutationFn: () => {
      const when = form.date && form.time
        ? new Date(`${form.date}T${form.time}:00`).toISOString()
        : new Date(form.date).toISOString();
      return atsApi.schedule({
        applicationId: form.applicationId,
        stage: form.stage,
        when,
        mode: form.mode,
        panel: panelNamesFor(form.panelEmployeeIds),
        panelEmployeeIds: form.panelEmployeeIds,
        meetingLink: form.mode === 'Virtual' ? form.meetingLink : null,
        instructions: form.instructions,
        notifyCandidate: form.notifyCandidate,
        notifyEmail: form.notifyCandidate ? form.personalEmail.trim() || null : null,
      });
    },
    onSuccess: async () => {
      notify.success(form.notifyCandidate
        ? 'Interview scheduled — candidate notified by email'
        : 'Interview scheduled');
      setOpen(false);
      setForm(emptyForm);
      setEditId(null);
      await client.invalidateQueries({ queryKey: ['ats', 'interviews'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const submit = useMutation({
    mutationFn: () => atsApi.feedback(feedbackId!, { ...feedback, rating: Number(feedback.rating) }),
    onSuccess: async () => {
      notify.success('Feedback submitted');
      setFeedbackId(null);
      await client.invalidateQueries({ queryKey: ['ats', 'interviews'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const setTab = (next: TabKey) => {
    const copy = new URLSearchParams(params);
    copy.set('tab', next);
    setParams(copy, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setJobFilter('All');
    setStageFilter('All');
    setModeFilter('All');
    setFromDate('');
    setToDate('');
  };

  const openSchedule = (row?: AtsInterview) => {
    setViewRow(null);
    setEditId(row?.id ?? null);
    setDrawerTab('Interview Details');
    if (row) {
      const when = new Date(row.when);
      const applicant = (applicants.data ?? []).find((item) => item.email === row.email && item.jobCode === row.jobCode);
      setForm({
        applicationId: applicant?.applicationId ?? '',
        stage: row.stage || 'L1 Interview',
        mode: row.mode || 'Virtual',
        date: when.toISOString().slice(0, 10),
        time: when.toTimeString().slice(0, 5),
        panelEmployeeIds: (row.panelMembers ?? []).map((member) => member.employeeId),
        meetingLink: row.meetingLink ?? '',
        instructions: row.instructions ?? '',
        notifyCandidate: true,
        personalEmail: row.email ?? applicant?.email ?? '',
      });
    } else {
      setForm(emptyForm);
    }
    setOpen(true);
  };

  const openView = (row: AtsInterview) => {
    setViewRow(row);
    setOpen(false);
  };

  const openFeedback = (id: string) => {
    setFeedback(EMPTY_FEEDBACK);
    setFeedbackId(id);
  };
  const feedbackRow = list.find((row) => row.id === feedbackId) ?? null;

  const jobCodes = useMemo(
    () => [...new Set(list.map((row) => row.jobCode).filter(Boolean) as string[])].sort(),
    [list],
  );
  const stages = useMemo(
    () => [...new Set(list.map((row) => row.stage).filter(Boolean))].sort(),
    [list],
  );
  const panelPeople = useMemo(() => {
    const people = new Map<string, { id: string; name: string; assigned: number; pending: number; completed: number }>();
    for (const row of list) {
      if (row.status === 'Cancelled') continue;
      for (const member of row.panelMembers ?? []) {
        const entry = people.get(member.employeeId) ?? { id: member.employeeId, name: member.name, assigned: 0, pending: 0, completed: 0 };
        entry.assigned += 1;
        if (row.status === 'Completed') entry.completed += 1;
        else entry.pending += 1;
        people.set(member.employeeId, entry);
      }
    }
    return [...people.values()].sort((a, b) => b.assigned - a.assigned || a.name.localeCompare(b.name));
  }, [list]);

  return (
    <PageShell
      title="Interview Management"
      description="Schedule interviews, track panel feedback and clear overdue L1 reminders."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / Interview Management</p>}
      actions={<Button onClick={() => openSchedule()}>+ Schedule Interview</Button>}
    >
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Scheduled" value={metrics.scheduled} icon={<CalendarClock className="h-4 w-4" />} tone="info" />
        <MetricCard label="Completed" value={metrics.completed} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <MetricCard label="Feedback Pending" value={metrics.pending} icon={<Clock3 className="h-4 w-4" />} tone="warning" />
        <MetricCard label="Overdue Feedback" value={metrics.overdue} icon={<TriangleAlert className="h-4 w-4" />} tone="danger" />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <TabsList variant="soft" className="flex-wrap">
          <TabsTrigger value="schedule">Interview Schedule</TabsTrigger>
          <TabsTrigger value="pending">Feedback Pending ({metrics.pending})</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="panel">Panel Management</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab !== 'panel' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[180px] flex-1">
              <Label className="block text-xs text-muted-foreground">Search</Label>
              <Input className="mt-1 h-9" placeholder="Search by candidate, job ID or role..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <SelectField label="Job ID" selectClassName="w-[115px]" value={jobFilter} onChange={setJobFilter} options={[['All', 'All'], ...jobCodes.map((code) => [code, code] as const)]} />
            <SelectField label="Stage" selectClassName="w-[115px]" value={stageFilter} onChange={setStageFilter} options={[['All', 'All'], ...stages.map((stage) => [stage, stage] as const)]} />
            <SelectField label="Mode" selectClassName="w-[105px]" value={modeFilter} onChange={setModeFilter} options={[['All', 'All'], ['Virtual', 'Virtual'], ['Onsite', 'Onsite']]} />
            <div>
              <Label className="block text-xs text-muted-foreground">From</Label>
              <Input className="mt-1 h-9 w-[135px]" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </div>
            <div>
              <Label className="block text-xs text-muted-foreground">To</Label>
              <Input className="mt-1 h-9 w-[135px]" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </div>
            <Button type="button" size="icon" variant="outline" className="h-9 w-9" title="Reset filters" aria-label="Reset filters" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {rows.isLoading ? <LoadingState label="Loading interviews…" /> : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="w-9 px-2.5 py-2.5">
                      <input
                        type="checkbox"
                        checked={selected.length > 0 && selected.length === filtered.length}
                        onChange={(event) => setSelected(event.target.checked ? filtered.map((row) => row.id) : [])}
                      />
                    </th>
                    {['Candidate', 'Job ID', 'Stage', 'Date & Time', 'Panel', 'Mode', 'Status'].map((head) => (
                      <th key={head} className="whitespace-nowrap px-2.5 py-2.5 font-medium">{head}</th>
                    ))}
                    <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={row.id} className="border-t align-middle hover:bg-muted/20">
                      <td className="w-9 px-2.5 py-2.5">
                        <input
                          type="checkbox"
                          checked={selected.includes(row.id)}
                          onChange={(event) => setSelected((prev) => event.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id))}
                        />
                      </td>
                      <td className="max-w-[210px] px-2.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">{initials(row.candidate)}</span>
                          <div className="min-w-0">
                            <div className="truncate font-medium" title={row.candidate}>{row.candidate}</div>
                            <div className="truncate text-xs text-muted-foreground" title={row.email ?? undefined}>{row.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-xs text-primary">{row.jobCode ?? '—'}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums">{formatWhen(row.when)}</td>
                      <td className="max-w-[120px] truncate px-2.5 py-2.5" title={row.panel || undefined}>{row.panel || '—'}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5">{row.mode || '—'}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={displayStatus(row)} tone={statusTone(row)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="View" onClick={() => openView(row)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="Edit / reschedule" onClick={() => openSchedule(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {row.status !== 'Completed' && (
                            <Button size="icon" variant="ghost" className="h-7 w-7" title="Submit feedback" aria-label="Submit feedback" onClick={() => openFeedback(row.id)}>
                              <MessageSquareText className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">No interviews match the current filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'panel' && (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>{['Panel Member', 'Interviews Assigned', 'Pending Feedback', 'Completed'].map((head) => <th key={head} className="whitespace-nowrap px-3 py-2">{head}</th>)}</tr>
            </thead>
            <tbody>
              {panelPeople.map((person) => (
                <tr key={person.id} className="border-t">
                  <td className="px-3 py-2 font-medium">{person.name}</td>
                  <td className="px-3 py-2">{person.assigned}</td>
                  <td className="px-3 py-2">{person.pending}</td>
                  <td className="px-3 py-2">{person.completed}</td>
                </tr>
              ))}
              {panelPeople.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">No panel assignments yet. Assign panel members when scheduling an interview.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>{editId ? 'Reschedule Interview' : 'Schedule Interview'}</SheetTitle>
          </SheetHeader>
          <div className="border-b px-4 py-3">
            <Tabs value={drawerTab} onValueChange={(value) => setDrawerTab(value as DrawerTab)}>
              <TabsList variant="soft" className="w-full justify-start">
                <TabsTrigger value="Interview Details">Interview Details</TabsTrigger>
                <TabsTrigger value="Panel Member">Panel Member</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {drawerTab === 'Interview Details' && (
              <>
                <label className="block text-sm">Candidate *
                  <select
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                    value={form.applicationId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      const next = (applicants.data ?? []).find((row) => row.applicationId === nextId);
                      setForm({
                        ...form,
                        applicationId: nextId,
                        personalEmail: next?.email ?? form.personalEmail,
                      });
                    }}
                  >
                    <option value="">Select</option>
                    {(applicants.data ?? []).map((row) => (
                      <option key={row.applicationId} value={row.applicationId}>{row.name} ({row.email}) · {row.jobCode}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">Job ID
                  <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={selectedApplicant?.jobCode ?? ''} disabled>
                    <option value="">{selectedApplicant ? `${selectedApplicant.jobCode} — ${selectedApplicant.title}` : 'Select candidate first'}</option>
                    {(jobs.data ?? []).map((job) => <option key={job.id} value={job.jobCode}>{job.jobCode} — {job.title}</option>)}
                  </select>
                </label>
                <label className="block text-sm">Interview Stage *
                  <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={form.stage} onChange={(event) => setForm({ ...form, stage: event.target.value })}>
                    {['L1 Interview', 'L2 Interview', 'HR Interview'].map((stage) => <option key={stage}>{stage}</option>)}
                  </select>
                </label>
                <div>
                  <Label>Interview Mode *</Label>
                  <div className="mt-2 flex gap-4 text-sm">
                    {['Virtual', 'Onsite'].map((mode) => (
                      <label key={mode} className="inline-flex items-center gap-2">
                        <input type="radio" name="mode" checked={form.mode === mode} onChange={() => setForm({ ...form, mode })} />
                        {mode}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Date *</Label>
                    <Input className="mt-1" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                  </div>
                  <div>
                    <Label>Time *</Label>
                    <Input className="mt-1" type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />
                  </div>
                </div>
                {form.mode === 'Virtual' && (
                  <div>
                    <Label>Meeting Link</Label>
                    <Input className="mt-1" placeholder="https://meet.example.com/..." value={form.meetingLink} onChange={(event) => setForm({ ...form, meetingLink: event.target.value })} />
                  </div>
                )}
                <div>
                  <Label>Notes / Instructions</Label>
                  <Textarea className="mt-1" value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} />
                </div>
                <div className="space-y-2 rounded-xl border p-3">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.notifyCandidate}
                      onChange={(event) => setForm({ ...form, notifyCandidate: event.target.checked })}
                    />
                    Notify candidate by personal email
                  </label>
                  {form.notifyCandidate && (
                    <div>
                      <Label>Personal mail ID *</Label>
                      <Input
                        className="mt-1"
                        type="email"
                        placeholder="candidate@example.com"
                        value={form.personalEmail}
                        onChange={(event) => setForm({ ...form, personalEmail: event.target.value })}
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Invite is sent to this address when you click Schedule Interview.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
            {drawerTab === 'Panel Member' && (
              <>
                <div>
                  <Label className="block text-xs font-medium">Interview Panel *</Label>
                  <div className="mt-1.5">
                    <AtsPanelMemberPicker
                      options={panelMemberOptions}
                      value={form.panelEmployeeIds}
                      onChange={(ids) => setForm({ ...form, panelEmployeeIds: ids })}
                      loading={employees.isLoading}
                    />
                  </div>
                </div>
                <div className="rounded-xl border p-3 text-sm text-muted-foreground">
                  Assigned panel members are notified in the HRMS. They can submit feedback after the interview using the Feedback action on the schedule table.
                </div>
              </>
            )}
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              onClick={() => schedule.mutate()}
              disabled={
                schedule.isPending
                || !form.applicationId
                || !form.date
                || !form.time
                || form.panelEmployeeIds.length === 0
                || (form.notifyCandidate && !form.personalEmail.trim().includes('@'))
              }
            >
              <CalendarClock className="mr-1 h-4 w-4" />
              {schedule.isPending ? 'Saving…' : 'Schedule Interview'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={!!viewRow} onOpenChange={(next) => !next && setViewRow(null)}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Interview Details</SheetTitle>
          </SheetHeader>
          {viewRow && (
            <div className="flex-1 overflow-y-auto px-4 py-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Detail label="Candidate" value={viewRow.candidate} />
                <Detail label="Job ID" value={viewRow.jobCode || '—'} />
                <div className="sm:col-span-2">
                  <Detail label="Email" value={viewRow.email || '—'} />
                </div>
                <div className="rounded-lg border px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Stage</p>
                  <div className="mt-1">
                    <StatusBadge label={viewRow.stage} tone={toneFor(viewRow.stage)} />
                  </div>
                </div>
                <div className="rounded-lg border px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</p>
                  <div className="mt-1">
                    <StatusBadge label={displayStatus(viewRow)} tone={statusTone(viewRow)} />
                  </div>
                </div>
                <Detail label="When" value={formatWhen(viewRow.when)} />
                <Detail label="Mode" value={viewRow.mode || '—'} />
                <div className="sm:col-span-2">
                  <Detail label="Panel" value={viewRow.panel || '—'} />
                </div>
                <div className="sm:col-span-2">
                  <Detail label="Meeting Link" value={viewRow.meetingLink || '—'} />
                </div>
                <div className="sm:col-span-2">
                  <Detail label="Instructions" value={viewRow.instructions || '—'} />
                </div>
              </div>
            </div>
          )}
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setViewRow(null)}>Close</Button>
            {viewRow && viewRow.status !== 'Completed' && (
              <Button onClick={() => { openFeedback(viewRow.id); setViewRow(null); }}>Submit Feedback</Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={!!feedbackId} onOpenChange={(next) => !next && setFeedbackId(null)}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Panel Feedback</SheetTitle>
          </SheetHeader>
          {feedbackRow && (
            <div className="border-b px-4 py-3">
              <div className="text-sm font-medium">{feedbackRow.candidate}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {feedbackRow.stage} · {feedbackRow.jobCode ?? '—'} · {formatWhen(feedbackRow.when)}
              </div>
            </div>
          )}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">Rating *
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={feedback.rating}
                  onChange={(event) => setFeedback({ ...feedback, rating: event.target.value })}
                >
                  {RATING_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="block text-sm">Recommendation *
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={feedback.recommendation}
                  onChange={(event) => setFeedback({ ...feedback, recommendation: event.target.value })}
                >
                  {RECOMMENDATION_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
            </div>
            <div>
              <Label>Technical feedback</Label>
              <Textarea className="mt-1" value={feedback.feedback} onChange={(event) => setFeedback({ ...feedback, feedback: event.target.value })} />
            </div>
            <div>
              <Label>Strengths</Label>
              <Textarea className="mt-1" value={feedback.strengths} onChange={(event) => setFeedback({ ...feedback, strengths: event.target.value })} />
            </div>
            <div>
              <Label>Weaknesses</Label>
              <Textarea className="mt-1" value={feedback.weaknesses} onChange={(event) => setFeedback({ ...feedback, weaknesses: event.target.value })} />
            </div>
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setFeedbackId(null)}>Cancel</Button>
            <Button
              onClick={() => submit.mutate()}
              disabled={submit.isPending || !feedback.rating || !feedback.recommendation}
            >
              {submit.isPending ? 'Submitting…' : 'Submit Feedback'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  selectClassName,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<readonly [string, string]>;
  selectClassName?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      <select className={`mt-1 block h-9 rounded-md border bg-background px-2.5 text-sm ${selectClassName ?? 'min-w-[120px]'}`} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

function formatWhen(value: string) {
  const date = new Date(value);
  return `${date.toLocaleDateString()} · ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function displayStatus(row: AtsInterview) {
  if (row.status === 'Completed') return 'Completed';
  if (row.feedbackOverdue || row.status === 'Overdue') return 'Overdue';
  if (row.status === 'Scheduled') return 'Scheduled';
  return row.status || 'Feedback Pending';
}

function statusTone(row: AtsInterview): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const status = displayStatus(row);
  if (status === 'Completed') return 'success';
  if (status === 'Overdue') return 'danger';
  if (status === 'Scheduled') return 'info';
  return 'warning';
}
