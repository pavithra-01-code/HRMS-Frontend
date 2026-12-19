import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  PauseCircle,
  RefreshCw,
  Search,
} from 'lucide-react';

import { AssignmentDetailDrawer } from '../components/assignments/AssignmentDetailDrawer';
import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { CountryFlagIcon } from '../components/PackStatusBadge';
import { GLOBAL_ONBOARDING_ROUTES } from '../constants/globalOnboarding.constants';
import { useGobOnboardingTracker } from '../hooks/useCandidateAssignments';

export default function OnboardingTrackerPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('all');
  const [countryCode, setCountryCode] = useState('');
  const [search, setSearch] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);

  const trackerQuery = useGobOnboardingTracker({
    status: status === 'all' ? undefined : status,
    countryCode: countryCode || undefined,
    search: search.trim() || undefined,
  });

  const summary = trackerQuery.data?.summary ?? {
    totalTracked: 0,
    assigned: 0,
    inProgress: 0,
    onHold: 0,
    completed: 0,
    overdue: 0,
  };
  const items = trackerQuery.data?.items ?? [];

  return (
    <GlobalOnboardingLayout>
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="gob-icon-badge mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl">
            <BarChart3 className="size-4" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
              Global Onboarding Tracker
            </h1>
            <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
              Monitor live candidate progress across assigned Global Onboarding packs, stages, and
              invitations.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.assignments)}
          className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium"
        >
          <ArrowLeft className="size-3.5" />
          Pack Assignment
        </button>
      </header>

      {/* Clickable KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { key: 'all', label: 'Total Tracked', value: summary.totalTracked, icon: BarChart3, color: 'text-[var(--gob-gold-light)]' },
          { key: 'inProgress', label: 'In Progress', value: summary.inProgress, icon: Clock, color: 'text-[var(--gob-gold)]' },
          { key: 'onHold', label: 'On Hold', value: summary.onHold, icon: PauseCircle, color: 'text-amber-300' },
          { key: 'completed', label: 'Completed', value: summary.completed, icon: CheckCircle2, color: 'text-emerald-300' },
          { key: 'overdue', label: 'Overdue Invites', value: summary.overdue, icon: AlertTriangle, color: 'text-red-300' },
        ].map((card) => {
          const Icon = card.icon;
          const active = status === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatus(card.key)}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                  : 'border-[var(--gob-border)] bg-[var(--gob-bg-panel)] hover:border-[var(--gob-border-strong)]'
              }`}
            >
              <div className="gob-icon-badge flex size-9 shrink-0 items-center justify-center rounded-lg">
                <Icon className={`size-4 ${card.color}`} />
              </div>
              <div>
                <p className="text-[11px] text-[var(--gob-text-secondary)]">{card.label}</p>
                <p className="text-lg font-semibold text-[var(--gob-text-primary)]">{card.value}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate, pack name, requisition or offer..."
            className="gob-input h-8 w-full rounded-lg pr-3 pl-9 text-xs"
          />
        </div>

        <select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          className="gob-input h-8 rounded-lg px-2.5 text-xs"
        >
          <option value="">Country: All</option>
          <option value="IN">India</option>
          <option value="AE">UAE</option>
        </select>

        <button
          type="button"
          onClick={() => void trackerQuery.refetch()}
          className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs"
        >
          <RefreshCw className="size-3.5 text-[var(--gob-gold)]" />
          Refresh
        </button>
      </div>

      {/* Tracker Table */}
      <section className="gob-panel overflow-hidden rounded-xl">
        <div className="gob-scrollbar overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[11px] font-medium text-[var(--gob-text-secondary)]">
                <th className="px-3.5 py-2.5">Candidate</th>
                <th className="px-3 py-2.5">Country</th>
                <th className="px-3 py-2.5">Assigned Pack</th>
                <th className="px-3 py-2.5">Current Stage</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Progress</th>
                <th className="px-3 py-2.5">Effective / Assigned</th>
                <th className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--gob-border)]">
              {trackerQuery.isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-3.5 py-3">
                      <div className="h-7 animate-pulse rounded bg-[var(--gob-bg-card)]" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <p className="text-sm font-medium text-[var(--gob-text-primary)]">
                      No tracked Global Onboarding assignments yet
                    </p>
                    <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
                      Assign a published onboarding pack in Candidate Pack Assignment to start
                      tracking candidates here.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.assignments)}
                      className="gob-btn-gold mt-3 h-8 rounded-lg px-4 text-xs"
                    >
                      Go to Pack Assignment
                    </button>
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr
                    key={row.assignmentId}
                    onClick={() => setSelectedAssignmentId(row.assignmentId)}
                    className="cursor-pointer transition-colors hover:bg-[var(--gob-bg-card-hover)]"
                  >
                    <td className="px-3.5 py-2.5">
                      <p className="font-semibold text-[var(--gob-text-primary)]">
                        {row.candidateName}
                      </p>
                      <p className="text-[11px] text-[var(--gob-text-muted)]">
                        {row.candidateEmail}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-[var(--gob-text-primary)]">
                        <CountryFlagIcon countryCode={row.countryCode} />
                        {row.countryName}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[var(--gob-text-primary)]">{row.packName}</p>
                      <p className="font-mono text-[10px] text-[var(--gob-text-muted)]">
                        v{row.packVersionNumber}.0 · {row.packCode}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-[var(--gob-text-secondary)]">
                      {row.currentStageName ?? 'All stages completed'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          row.assignmentStatus === 'Completed'
                            ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                            : row.assignmentStatus === 'OnHold'
                              ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                              : 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                        }`}
                      >
                        {row.assignmentStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="min-w-[120px] space-y-1">
                        <div className="flex justify-between text-[10px] text-[var(--gob-text-secondary)]">
                          <span>
                            {row.completedStages}/{row.applicableStages} stages
                          </span>
                          <span className="font-semibold text-[var(--gob-gold-light)]">
                            {row.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gob-bg-primary)]">
                          <div
                            className="h-full rounded-full bg-[var(--gob-gold)]"
                            style={{ width: `${row.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-[var(--gob-text-secondary)]">
                      <p>{row.effectiveFromDate ?? '—'}</p>
                      <p className="text-[10px] text-[var(--gob-text-muted)]">
                        Assigned {new Date(row.assignedAtUtc).toLocaleDateString()}
                      </p>
                    </td>
                    <td
                      className="px-3.5 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedAssignmentId(row.assignmentId)}
                        className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px]"
                      >
                        <Eye className="size-3.5 text-[var(--gob-gold)]" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AssignmentDetailDrawer
        assignmentId={selectedAssignmentId}
        open={Boolean(selectedAssignmentId)}
        onClose={() => setSelectedAssignmentId(null)}
        onRequestReassign={() => {
          setSelectedAssignmentId(null);
          navigate(GLOBAL_ONBOARDING_ROUTES.assignments);
        }}
      />
    </GlobalOnboardingLayout>
  );
}
