import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronDown, RefreshCw, Search, UserRoundSearch } from 'lucide-react';

import { cn } from '@/utils/cn';

import { CountryFlagIcon } from '../components/PackStatusBadge';
import { HrAssignmentReviewDrawer } from '../components/runtime/HrAssignmentReviewDrawer';
import { useGobAssignmentCandidates } from '../hooks/useCandidateAssignments';
import type { GobAssignmentCandidateRow } from '../types/assignment.types';
import '../theme/global-onboarding.css';

function displayPackStatus(row: GobAssignmentCandidateRow): string {
  if (
    (row.assignmentStatus === 'InProgress' || row.assignmentStatus === 'Completed') &&
    row.invitationStatus === 'PackageSubmitted'
  ) {
    return 'Submitted';
  }
  if (row.invitationStatus === 'PackageSubmitted') return 'Submitted';
  if (row.assignmentStatus === 'InProgress') return 'In Progress';
  if (row.assignmentStatus === 'InvitationSent' || row.invitationStatus === 'Sent') {
    return 'Invitation Sent';
  }
  return row.assignmentStatus || row.invitationStatus || 'Assigned';
}

function reviewPriority(row: GobAssignmentCandidateRow): number {
  const status = displayPackStatus(row);
  let score = row.progressPercent ?? 0;
  if (status === 'Submitted') score += 1000;
  else if (row.assignmentStatus === 'Completed') score += 800;
  else if (row.assignmentStatus === 'InProgress' || status === 'In Progress') score += 500;
  else if (status === 'Invitation Sent') score += 200;
  if (row.countryCode === 'AE') score += 50;
  return score;
}

export default function HrReviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const assignmentFromUrl = searchParams.get('assignmentId');

  const [search, setSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    assignmentFromUrl,
  );

  // Same source as Candidate Pack Assignment — tracker endpoint can return empty.
  const candidatesQuery = useGobAssignmentCandidates({
    tab: 'all',
    search: search.trim() || undefined,
    page: 1,
    pageSize: 200,
    sortBy: 'progress',
    sortDir: 'desc',
  });

  const items = useMemo(() => {
    const rows = candidatesQuery.data?.items ?? [];
    return rows
      .filter((row) => Boolean(row.assignmentId))
      .slice()
      .sort((a, b) => reviewPriority(b) - reviewPriority(a));
  }, [candidatesQuery.data?.items]);

  useEffect(() => {
    if (assignmentFromUrl) {
      setSelectedAssignmentId(assignmentFromUrl);
      return;
    }
    if (!selectedAssignmentId && items.length > 0) {
      const best = items[0];
      if (!best.assignmentId) return;
      setSelectedAssignmentId(best.assignmentId);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('assignmentId', best.assignmentId!);
          return next;
        },
        { replace: true },
      );
    }
  }, [assignmentFromUrl, items, selectedAssignmentId, setSearchParams]);

  function selectAssignment(assignmentId: string) {
    setSelectedAssignmentId(assignmentId);
    setPickerOpen(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('assignmentId', assignmentId);
        return next;
      },
      { replace: true },
    );
  }

  const selected = items.find((r) => r.assignmentId === selectedAssignmentId);

  if (candidatesQuery.isLoading && !selectedAssignmentId) {
    return (
      <div className="gob-theme rounded-2xl border border-[var(--gob-border)] p-8">
        <div className="mx-auto max-w-[1400px] space-y-3">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
          <div className="h-72 animate-pulse rounded-xl bg-[var(--gob-bg-card)]" />
        </div>
      </div>
    );
  }

  if (candidatesQuery.isError) {
    return (
      <div className="gob-theme rounded-2xl border border-[var(--gob-border)] p-8">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center py-16 text-center">
          <p className="text-sm font-semibold text-[var(--gob-text-primary)]">
            Could not load assignments for HR Review
          </p>
          <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
            {candidatesQuery.error instanceof Error
              ? candidatesQuery.error.message
              : 'Try Refresh.'}
          </p>
          <button
            type="button"
            onClick={() => void candidatesQuery.refetch()}
            className="gob-btn-outline-gold mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs"
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </button>
        </div>
      </div>
    );
  }

  if (!selectedAssignmentId || items.length === 0) {
    return (
      <div className="gob-theme rounded-2xl border border-[var(--gob-border)] p-8">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center py-16 text-center">
          <UserRoundSearch className="size-10 text-[var(--gob-text-muted)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--gob-text-primary)]">
            No pack assignments ready for HR Review
          </p>
          <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
            Assign a pack from Candidate Pack Assignment first, then open HR Review.
          </p>
          <button
            type="button"
            onClick={() => void candidatesQuery.refetch()}
            className="gob-btn-outline-gold mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs"
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="gob-theme space-y-3">
      <div className="relative flex flex-wrap items-center gap-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2">
        <span className="text-[10px] font-semibold tracking-wide text-[var(--gob-text-muted)] uppercase">
          Assignment
        </span>
        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          className="inline-flex min-w-[220px] flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-1.5 text-left text-xs hover:border-[var(--gob-border-strong)]"
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected && <CountryFlagIcon countryCode={selected.countryCode} />}
            <span className="truncate font-semibold text-[var(--gob-text-primary)]">
              {selected?.fullName ?? 'Select candidate'}
            </span>
            {selected && (
              <span className="truncate text-[var(--gob-text-muted)]">
                · {selected.assignedPackName ?? 'Pack'} · {displayPackStatus(selected)}
              </span>
            )}
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-[var(--gob-text-muted)]" />
        </button>
        <div className="relative min-w-[180px] flex-1 sm:max-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter candidates…"
            className="gob-input h-8 w-full rounded-lg pr-2 pl-8 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void candidatesQuery.refetch()}
          className="gob-btn-ghost inline-flex size-8 items-center justify-center rounded-lg"
          title="Refresh"
        >
          <RefreshCw className="size-3.5 text-[var(--gob-gold)]" />
        </button>

        {pickerOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-20 cursor-default"
              aria-label="Close picker"
              onClick={() => setPickerOpen(false)}
            />
            <ul className="absolute top-full right-3 left-3 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] shadow-xl">
              {items.map((row) => {
                const id = row.assignmentId!;
                const active = id === selectedAssignmentId;
                const shown = displayPackStatus(row);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => selectAssignment(id)}
                      className={cn(
                        'flex w-full items-start gap-2 px-3 py-2.5 text-left text-xs',
                        active
                          ? 'bg-[var(--gob-gold-soft)]'
                          : 'hover:bg-[var(--gob-bg-card-hover)]',
                      )}
                    >
                      <CountryFlagIcon countryCode={row.countryCode} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--gob-text-primary)]">{row.fullName}</p>
                        <p className="truncate text-[10px] text-[var(--gob-text-muted)]">
                          {row.assignedPackName ?? 'Pack'} · {row.completedStages}/
                          {row.applicableStages} · {row.progressPercent}%
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          shown === 'Submitted'
                            ? 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                            : 'border-[var(--gob-border)] text-[var(--gob-text-secondary)]',
                        )}
                      >
                        {shown}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <HrAssignmentReviewDrawer
        key={selectedAssignmentId}
        assignmentId={selectedAssignmentId}
        open
        mode="inline"
        initialView="prehire"
        hideBack
        onClose={() => undefined}
      />
    </div>
  );
}
