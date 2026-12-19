import { useQuery } from '@tanstack/react-query';
import { Expand, ImageOff, Monitor, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import {
  getEmsMenu,
  getEmsScreenshotImage,
  getEmsScreenshots,
  type EmsScope,
  type EmsScreenshot,
} from '../api/ems.api';
import {
  getEmsBridgeEmployeeScreenshots,
  getEmsBridgeEmployees,
  getEmsBridgeScreenshotImage,
  type EmsBridgeEmployeeRow,
  type EmsBridgeScreenshotFrame,
} from '../api/emsBridge.api';
import { emsTodayIso } from '../emsDate';

type ScreenshotSource = 'bridge' | 'native';
type GalleryFrame = EmsBridgeScreenshotFrame & { source: ScreenshotSource };

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';
const NATIVE_SCOPES: EmsScope[] = ['organization', 'team', 'me'];
const PAGE_SIZE = 24;
const TIME_OPTIONS = [
  { value: 'all', label: 'All Day' },
  ...Array.from({ length: 24 }, (_, hour) => ({
    value: String(hour),
    label: `${String(hour).padStart(2, '0')}:00 – ${String(hour).padStart(2, '0')}:59`,
  })),
] as const;

function GallerySkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-9 w-40 animate-pulse rounded-md bg-muted/50" />
        ))}
      </div>
      <div className="rounded-xl border border-border/60 bg-card p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border border-border/50">
              <div className="aspect-video animate-pulse bg-muted/60" />
              <div className="space-y-2 p-3">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/60" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted/40" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function useInView(enabled: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || visible) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '160px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, visible]);

  return { ref, visible };
}

function ScreenshotImage({
  screenshotId,
  employeePublicId,
  source,
  className,
  eager = false,
  alt = 'Employee screenshot',
}: {
  screenshotId: string;
  employeePublicId: string;
  source: ScreenshotSource;
  className?: string;
  eager?: boolean;
  alt?: string;
}) {
  const { ref, visible } = useInView(!eager);
  const shouldLoad = eager || visible;

  const image = useQuery({
    queryKey:
      source === 'native'
        ? ['ems', 'screenshot-image', screenshotId]
        : ['ems-bridge', 'screenshot-image', screenshotId, employeePublicId],
    queryFn: () =>
      source === 'native'
        ? getEmsScreenshotImage(screenshotId)
        : getEmsBridgeScreenshotImage(screenshotId, employeePublicId),
    // Native images are addressed by screenshot id alone; only the bridge path needs the employee id.
    enabled: Boolean(shouldLoad && screenshotId && (source === 'native' || employeePublicId)),
    retry: source === 'native' ? 1 : false,
    staleTime: 5 * 60_000,
  });

  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!(image.data instanceof Blob) || image.data.size === 0) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(image.data);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [image.data]);

  // Also covers the render between data arriving and the object URL effect running.
  if (!shouldLoad || image.isPending || (image.isSuccess && !url)) {
    return <div ref={ref} className={cn('animate-pulse bg-muted', className)} aria-hidden />;
  }

  if (image.isError || !url) {
    const detail =
      image.error instanceof Error && image.error.message.trim()
        ? image.error.message.trim()
        : 'Image unavailable';
    return (
      <div
        ref={ref}
        className={cn('flex flex-col items-center justify-center gap-1.5 bg-muted text-muted-foreground', className)}
      >
        <ImageOff className="size-5 opacity-70" aria-hidden />
        <span className="px-2 text-center text-xs">{detail}</span>
      </div>
    );
  }

  return (
    <div ref={ref} className="contents">
      <img src={url} alt={alt} className={className} />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-2 border-b border-border/40 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium">{value}</dd>
    </div>
  );
}

function employeeLabel(person: EmsBridgeEmployeeRow) {
  if (person.empCode && person.fullName) return `${person.empCode} — ${person.fullName}`;
  return person.fullName ?? person.empCode ?? person.publicId;
}

function formatCaptureTime(frame: EmsBridgeScreenshotFrame) {
  if (frame.capturedAtFormatted?.trim()) return frame.capturedAtFormatted.trim();
  if (!frame.capturedAtUtc) return '—';
  const date = new Date(frame.capturedAtUtc);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatCaptureFull(frame: EmsBridgeScreenshotFrame) {
  if (!frame.capturedAtUtc) return formatCaptureTime(frame);
  const date = new Date(frame.capturedAtUtc);
  if (Number.isNaN(date.getTime())) return formatCaptureTime(frame);
  return date.toLocaleString();
}

function toNativeFrame(shot: EmsScreenshot): GalleryFrame {
  return {
    screenshotId: shot.id,
    capturedAtUtc: shot.capturedAtUtc,
    blurApplied: shot.blurred,
    source: 'native',
  };
}

function matchesSearch(person: EmsBridgeEmployeeRow, needle: string) {
  const value = needle.trim().toLowerCase();
  if (!value) return true;
  return [person.fullName, person.empCode].some((field) => field?.toLowerCase().includes(value));
}

export function EmsScreenshotsPage() {
  usePageTitle('Screenshot Gallery');
  const [date, setDate] = useState(emsTodayIso);
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [timeRange, setTimeRange] = useState('all');
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<GalleryFrame | null>(null);

  // Native HRMS storage (IngestMode Native/Dual); empty for Master-only setups so bridge stays the fallback.
  const menu = useQuery({
    queryKey: ['ems', 'menu'],
    queryFn: getEmsMenu,
    staleTime: 60_000,
    retry: false,
  });

  const nativeScope = useMemo(() => {
    const keys = new Set((menu.data?.items ?? []).map((item) => item.key));
    if (!keys.has('screenshots')) return null;
    return NATIVE_SCOPES.find((scope) => keys.has(scope)) ?? null;
  }, [menu.data]);

  const nativeDay = useQuery({
    queryKey: ['ems', 'screenshots', nativeScope, date],
    queryFn: () => (nativeScope ? getEmsScreenshots(nativeScope, date) : Promise.resolve([])),
    enabled: Boolean(nativeScope),
    retry: false,
  });

  const employees = useQuery({
    queryKey: ['ems-bridge', 'employees', date, department, search],
    queryFn: () =>
      getEmsBridgeEmployees({
        date,
        department: department || undefined,
        search: search || undefined,
      }),
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const bridgePeople = useMemo(
    () => (employees.data ?? []).filter((row) => row.publicId && row.publicId !== EMPTY_GUID),
    [employees.data],
  );

  const people = useMemo(() => {
    const rows = [...bridgePeople];
    const known = new Set(rows.map((row) => row.publicId));
    // Native-only employees (no EMS Master mapping) have no department, so hide them under a department filter.
    if (!department) {
      for (const shot of nativeDay.data ?? []) {
        if (!shot.employeeId || shot.employeeId === EMPTY_GUID || known.has(shot.employeeId)) continue;
        const row: EmsBridgeEmployeeRow = {
          publicId: shot.employeeId,
          empCode: shot.employeeCode || null,
          fullName: shot.employeeName || null,
          totalDurationSeconds: 0,
          systemProductivityPct: 0,
          userActiveProductivityPct: 0,
        };
        known.add(shot.employeeId);
        if (matchesSearch(row, search)) rows.push(row);
      }
    }
    return rows.sort((a, b) => (a.fullName ?? '').localeCompare(b.fullName ?? ''));
  }, [bridgePeople, nativeDay.data, department, search]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const row of employees.data ?? []) {
      if (row.department?.trim()) set.add(row.department.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [employees.data]);

  useEffect(() => {
    if (!employeeId) {
      const first = people[0]?.publicId;
      if (first) setEmployeeId(first);
      return;
    }
    if (!people.some((person) => person.publicId === employeeId)) {
      setEmployeeId(people[0]?.publicId ?? '');
    }
  }, [employeeId, people]);

  useEffect(() => {
    setPage(1);
    setOpened(null);
  }, [employeeId, date, timeRange, department, search]);

  const selectedEmployee = useMemo(
    () => people.find((person) => person.publicId === employeeId) ?? null,
    [employeeId, people],
  );

  const isBridgeEmployee = useMemo(
    () => bridgePeople.some((person) => person.publicId === employeeId),
    [bridgePeople, employeeId],
  );

  const hour = timeRange === 'all' ? null : Number(timeRange);
  const shots = useQuery({
    queryKey: ['ems-bridge', 'screenshots', employeeId, date, timeRange],
    queryFn: () =>
      getEmsBridgeEmployeeScreenshots(employeeId, date, {
        allDay: timeRange === 'all',
        hour,
      }),
    enabled: Boolean(employeeId && isBridgeEmployee),
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const nativeShots = useQuery({
    queryKey: ['ems', 'screenshots', nativeScope, date, employeeId],
    queryFn: () => (nativeScope ? getEmsScreenshots(nativeScope, date, employeeId) : Promise.resolve([])),
    enabled: Boolean(nativeScope && employeeId),
    retry: false,
  });

  const frames = useMemo<GalleryFrame[]>(() => {
    const native = (nativeShots.data ?? [])
      .filter((shot) => hour == null || new Date(shot.capturedAtUtc).getHours() === hour)
      .sort((a, b) => a.capturedAtUtc.localeCompare(b.capturedAtUtc))
      .map(toNativeFrame);
    if (native.length > 0) return native;
    return (shots.data?.sections ?? []).flatMap((section) =>
      (section.frames ?? []).map((frame) => ({ ...frame, source: 'bridge' as const })),
    );
  }, [nativeShots.data, shots.data?.sections, hour]);

  const shotsLoading = (isBridgeEmployee && shots.isLoading) || nativeShots.isLoading;
  const shotsError =
    frames.length > 0
      ? null
      : isBridgeEmployee && shots.isError
        ? shots.error
        : nativeShots.isError
          ? nativeShots.error
          : null;
  const peopleLoading = employees.isPending || (employees.isError && (menu.isPending || nativeDay.isLoading));

  const visibleFrames = useMemo(() => frames.slice(0, page * PAGE_SIZE), [frames, page]);
  const hasMore = visibleFrames.length < frames.length;
  const openedIndex = opened ? frames.findIndex((frame) => frame.screenshotId === opened.screenshotId) : -1;

  if (peopleLoading) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Screenshot Gallery"
          description="View employee screenshots captured at regular intervals."
        />
        <GallerySkeleton />
      </div>
    );
  }

  if (employees.isError && people.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Screenshot Gallery"
          description="View employee screenshots captured at regular intervals."
        />
        <ErrorState error={normalizeApiError(employees.error)} onRetry={() => void employees.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Screenshot Gallery"
        description="View employee screenshots captured at regular intervals."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              void employees.refetch();
              if (isBridgeEmployee) void shots.refetch();
              if (nativeScope) {
                void nativeDay.refetch();
                if (employeeId) void nativeShots.refetch();
              }
            }}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={employeeId}
          onChange={(event) => setEmployeeId(event.target.value)}
          className="h-9 min-w-56 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Employee"
        >
          <option value="">Select employee</option>
          {people.map((person) => (
            <option key={person.publicId} value={person.publicId}>
              {employeeLabel(person)}
            </option>
          ))}
        </select>

        <select
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          className="h-9 min-w-40 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Department"
        >
          <option value="">All departments</option>
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Date"
        />

        <select
          value={timeRange}
          onChange={(event) => setTimeRange(event.target.value)}
          className="h-9 min-w-44 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Time range"
        >
          {TIME_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search employee"
          className="h-9 w-48 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Search employee"
        />
      </div>

      {!employeeId ? (
        <EmptyState
          title="Choose an employee"
          description="Select a mapped employee to load screenshot captures for the chosen date."
        />
      ) : shotsLoading ? (
        <GallerySkeleton />
      ) : shotsError ? (
        <ErrorState
          error={normalizeApiError(shotsError)}
          onRetry={() => {
            if (isBridgeEmployee) void shots.refetch();
            if (nativeScope) void nativeShots.refetch();
          }}
        />
      ) : frames.length === 0 ? (
        <div className="rounded-xl border border-border/60 bg-card p-8">
          <EmptyState
            title="No screenshots available"
            description={
              timeRange === 'all'
                ? 'No captures were stored for this employee on the selected date. When the EMS agent uploads screenshots, they will appear here.'
                : 'No captures were stored for this employee in the selected hour. Try All Day or another time range.'
            }
          />
        </div>
      ) : (
        <div className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing {visibleFrames.length} of {frames.length} capture
              {frames.length === 1 ? '' : 's'}
              {selectedEmployee ? ` · ${employeeLabel(selectedEmployee)}` : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleFrames.map((frame, index) => (
              <article
                key={frame.screenshotId}
                className="group overflow-hidden rounded-lg border border-border/60 bg-background transition-colors hover:border-primary/40"
              >
                <div className="relative">
                  <ScreenshotImage
                    screenshotId={frame.screenshotId}
                    employeePublicId={employeeId}
                    source={frame.source}
                    eager={frame.source === 'native' && index < 4}
                    className="aspect-video w-full bg-muted object-cover"
                    alt={`Screenshot at ${formatCaptureTime(frame)}`}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute right-2 top-2 size-8 opacity-90 shadow-sm"
                    aria-label="View full-size screenshot"
                    onClick={() => setOpened(frame)}
                  >
                    <Expand className="size-3.5" aria-hidden />
                  </Button>
                </div>
                <div className="space-y-1.5 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {selectedEmployee?.fullName ?? 'Employee'}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {selectedEmployee?.empCode ?? '—'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatCaptureTime(frame)}
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <Monitor className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{frame.deviceName?.trim() || 'Unknown device'}</span>
                  </p>
                  {(frame.processName || frame.windowTitle) && (
                    <p className="truncate text-xs text-muted-foreground">
                      {[frame.processName, frame.windowTitle].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {hasMore ? (
            <div className="mt-4 flex justify-center">
              <Button type="button" variant="outline" size="sm" onClick={() => setPage((current) => current + 1)}>
                Load more screenshots
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <Dialog open={Boolean(opened)} onOpenChange={(open) => !open && setOpened(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          {opened && selectedEmployee ? (
            <>
              <DialogHeader>
                <DialogTitle>Screenshot preview</DialogTitle>
                <DialogDescription>
                  {employeeLabel(selectedEmployee)} · {formatCaptureFull(opened)}
                </DialogDescription>
              </DialogHeader>

              <ScreenshotImage
                screenshotId={opened.screenshotId}
                employeePublicId={employeeId}
                source={opened.source}
                eager
                className="max-h-[28rem] w-full rounded-md bg-black/40 object-contain"
                alt={`Full-size screenshot at ${formatCaptureFull(opened)}`}
              />

              <dl className="rounded-lg border border-border/50 px-3">
                <DetailRow label="Employee" value={selectedEmployee.fullName ?? '—'} />
                <DetailRow label="Employee code" value={selectedEmployee.empCode ?? '—'} />
                <DetailRow label="Department" value={selectedEmployee.department ?? '—'} />
                <DetailRow label="Device" value={opened.deviceName?.trim() || 'Unknown device'} />
                <DetailRow label="Captured" value={formatCaptureFull(opened)} />
                <DetailRow label="Resolution" value={opened.resolution ?? '—'} />
                <DetailRow
                  label="Application"
                  value={
                    [opened.processName, opened.windowTitle].filter(Boolean).join(' · ') || 'Not available'
                  }
                />
              </dl>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={openedIndex <= 0}
                  onClick={() => setOpened(frames[openedIndex - 1] ?? null)}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground">
                  {openedIndex + 1} of {frames.length}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={openedIndex >= frames.length - 1}
                    onClick={() => setOpened(frames[openedIndex + 1] ?? null)}
                  >
                    Next
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setOpened(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
