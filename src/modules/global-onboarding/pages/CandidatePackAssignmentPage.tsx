import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import {
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Layers,
  Mail,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import { AssignmentDetailDrawer } from '../components/assignments/AssignmentDetailDrawer';
import { AssignPackDrawer } from '../components/assignments/AssignPackDrawer';
import { BulkAssignDrawer } from '../components/assignments/BulkAssignDrawer';
import { DirectInviteDrawer } from '../components/assignments/DirectInviteDrawer';
import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { CountryFlagIcon } from '../components/PackStatusBadge';
import { GLOBAL_ONBOARDING_ROUTES } from '../constants/globalOnboarding.constants';
import {
  useGobAssignmentCandidates,
  useGobAssignmentFacets,
  useGobSendInvitation,
} from '../hooks/useCandidateAssignments';
import type {
  AssignmentTabKey,
  GobAssignmentCandidateFilter,
  GobAssignmentCandidateRow,
} from '../types/assignment.types';

function OfferStatusPill({ status }: { status: string }) {
  const lower = status.toLowerCase();
  if (lower.includes('accept') || lower === 'hired') {
    return (
      <span className="inline-flex items-center rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
        {status}
      </span>
    );
  }
  if (lower.includes('sent') || lower.includes('pending') || lower.includes('offer')) {
    return (
      <span className="inline-flex items-center rounded-md border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-[var(--gob-border-strong)] bg-[var(--gob-bg-card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--gob-text-secondary)]">
      {status}
    </span>
  );
}

function PackStatusPill({ status }: { status: string }) {
  switch (status) {
    case 'Unassigned':
      return (
        <span className="inline-flex items-center rounded-md border border-[var(--gob-border-strong)] bg-[var(--gob-bg-card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--gob-text-secondary)]">
          Not Assigned
        </span>
      );
    case 'Assigned':
    case 'InvitationSent':
      return (
        <span className="inline-flex items-center rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          {status === 'InvitationSent' ? 'Invitation Sent' : 'Assigned'}
        </span>
      );
    case 'InProgress':
      return (
        <span className="inline-flex items-center rounded-md border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
          In Progress
        </span>
      );
    case 'Submitted':
      return (
        <span className="inline-flex items-center rounded-md border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--gob-gold-light)]">
          Submitted
        </span>
      );
    case 'OnHold':
      return (
        <span className="inline-flex items-center rounded-md border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
          On Hold
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center rounded-md border border-emerald-500/45 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
          Completed
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md border border-red-500/35 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
          {status}
        </span>
      );
  }
}

export default function CandidatePackAssignmentPage() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<AssignmentTabKey>('all');
  const [companyId, setCompanyId] = useState<string>('');
  const [countryCode, setCountryCode] = useState<string>('');
  const [packName, setPackName] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [legalEntity, setLegalEntity] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [jobRole, setJobRole] = useState<string>('');
  const [employeeType, setEmployeeType] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [sortBy, setSortBy] = useState<string>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [assignDrawer, setAssignDrawer] = useState<{
    open: boolean;
    candidate: GobAssignmentCandidateRow | null;
    mode: 'assign' | 'reassign';
  }>({ open: false, candidate: null, mode: 'assign' });
  const [bulkOpen, setBulkOpen] = useState(false);
  const [directInviteOpen, setDirectInviteOpen] = useState(false);
  const [detailAssignmentId, setDetailAssignmentId] = useState<string | null>(null);
  const [detailOpenReview, setDetailOpenReview] = useState(false);
  const [detailRow, setDetailRow] = useState<GobAssignmentCandidateRow | null>(null);
  const [openMenuRow, setOpenMenuRow] = useState<GobAssignmentCandidateRow | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

  const filter: GobAssignmentCandidateFilter = useMemo(
    () => ({
      tab,
      companyId: companyId ? Number(companyId) : undefined,
      countryCode: countryCode || undefined,
      packName: packName || undefined,
      location: location || undefined,
      legalEntity: legalEntity || undefined,
      department: department || undefined,
      jobRole: jobRole || undefined,
      employeeType: employeeType || undefined,
      status: statusFilter || undefined,
      search: search.trim() || undefined,
      sortBy: sortBy === 'default' ? undefined : sortBy,
      sortDir,
      page,
      pageSize,
    }),
    [
      tab,
      companyId,
      countryCode,
      packName,
      location,
      legalEntity,
      department,
      jobRole,
      employeeType,
      statusFilter,
      search,
      sortBy,
      sortDir,
      page,
      pageSize,
    ],
  );

  const candidatesQuery = useGobAssignmentCandidates(filter);
  const facetsQuery = useGobAssignmentFacets();
  const sendInviteMut = useGobSendInvitation();

  const data = candidatesQuery.data;
  const rows = data?.items ?? [];
  const counts = data?.counts ?? {
    all: 0,
    offerAccepted: 0,
    unassigned: 0,
    assigned: 0,
    inProgress: 0,
    completed: 0,
    onHold: 0,
    cancelled: 0,
  };
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const facets = facetsQuery.data;

  useEffect(() => {
    if (!openMenuRow) return;
    const close = () => setOpenMenuRow(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenuRow]);

  const selectedRows = useMemo(
    () => rows.filter((r) => selectedIds.includes(r.candidateId)),
    [rows, selectedIds],
  );

  const allOnPageSelected =
    rows.length > 0 && rows.every((r) => selectedIds.includes(r.candidateId));

  function toggleSelectAll() {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !rows.some((r) => r.candidateId === id)));
    } else {
      const next = new Set(selectedIds);
      rows.forEach((r) => next.add(r.candidateId));
      setSelectedIds(Array.from(next));
    }
  }

  function toggleSelectOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleResetFilters() {
    setCompanyId('');
    setCountryCode('');
    setPackName('');
    setLocation('');
    setLegalEntity('');
    setDepartment('');
    setJobRole('');
    setEmployeeType('');
    setStatusFilter('');
    setSearch('');
    setPage(1);
  }

  function handleExportCsv() {
    if (rows.length === 0) {
      toast.info('No candidates to export.');
      return;
    }
    const headers = [
      'Candidate Code',
      'Full Name',
      'Email',
      'Requisition',
      'Offer Number',
      'Country',
      'Role',
      'Offer Status',
      'Assigned Pack',
      'Pack Status',
      'Progress %',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.candidateCode,
          `"${r.fullName.replace(/"/g, '""')}"`,
          r.email,
          r.requisitionCode ?? '',
          r.offerNumber ?? '',
          r.countryName,
          `"${r.position.replace(/"/g, '""')}"`,
          r.offerStatus,
          `"${(r.assignedPackName ?? '').replace(/"/g, '""')}"`,
          r.assignmentStatus,
          String(r.progressPercent),
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `global-onboarding-assignments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} candidate row(s) to CSV.`);
  }

  const tabs: Array<{ key: AssignmentTabKey; label: string; count: number }> = [
    { key: 'all', label: 'All Candidates', count: counts.all },
    { key: 'offerAccepted', label: 'Offer Accepted', count: counts.offerAccepted },
    { key: 'assigned', label: 'Assigned', count: counts.assigned },
    { key: 'inProgress', label: 'In Progress', count: counts.inProgress },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'onHold', label: 'On Hold', count: counts.onHold },
  ];

  const showingFrom = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const showingTo = Math.min(page * pageSize, totalCount);

  return (
    <GlobalOnboardingLayout>
      {/* Top Header — title left, actions pinned top-right */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
            Candidate Pack Assignment
          </h1>
          <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
            Assign published onboarding packs to offer-accepted candidates and track their
            onboarding progress end-to-end.
          </p>
        </div>

        <div className="ml-auto flex max-w-[min(100%,42rem)] shrink-0 flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setDirectInviteOpen(true)}
            className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
          >
            <UserPlus className="size-3.5" />
            New Direct Invite
          </button>

          <button
            type="button"
            disabled={selectedRows.length === 0}
            onClick={() => setBulkOpen(true)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-45"
          >
            <Users className="size-3.5 text-[var(--gob-gold)]" />
            Bulk Assign{selectedRows.length > 0 ? ` (${selectedRows.length})` : ''}
          </button>

          <button
            type="button"
            onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.hrReview)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
          >
            <ClipboardCheck className="size-3.5 text-[var(--gob-gold)]" />
            HR Review
          </button>

          <button
            type="button"
            onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.tracker)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
          >
            <BarChart3 className="size-3.5 text-[var(--gob-gold)]" />
            Onboarding Tracker
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
          >
            <Download className="size-3.5 text-[var(--gob-gold)]" />
            Export
          </button>
        </div>
      </header>

      {/* 4 Clickable KPI Cards matching Reference Screenshot */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            tabKey: 'offerAccepted' as AssignmentTabKey,
            label: 'Offer Accepted',
            value: counts.offerAccepted,
            icon: Users,
            iconCls: 'text-[var(--gob-gold)]',
          },
          {
            tabKey: 'assigned' as AssignmentTabKey,
            label: 'Pack Assigned',
            value: counts.assigned + counts.inProgress + counts.completed + counts.onHold,
            icon: Layers,
            iconCls: 'text-[var(--gob-gold-light)]',
          },
          {
            tabKey: 'inProgress' as AssignmentTabKey,
            label: 'In Progress',
            value: counts.inProgress,
            icon: Clock,
            iconCls: 'text-amber-300',
          },
          {
            tabKey: 'completed' as AssignmentTabKey,
            label: 'Completed',
            value: counts.completed,
            icon: CheckCircle2,
            iconCls: 'text-emerald-400',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          const isActive = tab === kpi.tabKey;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => {
                setTab(kpi.tabKey);
                setPage(1);
                setSelectedIds([]);
              }}
              className={cn(
                'flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all',
                isActive
                  ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                  : 'border-[var(--gob-border)] bg-[var(--gob-bg-panel)] hover:border-[var(--gob-border-strong)]',
              )}
            >
              <div className="gob-icon-badge flex size-10 shrink-0 items-center justify-center rounded-xl">
                <Icon className={`size-5 ${kpi.iconCls}`} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  {kpi.label}
                </p>
                <p className="mt-0.5 text-xl font-bold tracking-tight text-[var(--gob-text-primary)]">
                  {kpi.value}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pill Status Tabs matching Reference */}
      <div role="tablist" className="gob-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {tabs.map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setTab(t.key);
                setPage(1);
                setSelectedIds([]);
              }}
              className={cn(
                'shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors',
                isActive
                  ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                  : 'border-[var(--gob-border)] bg-[var(--gob-bg-panel)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-strong)] hover:text-[var(--gob-text-primary)]',
              )}
            >
              {t.label} <span className="opacity-80">({t.count})</span>
            </button>
          );
        })}
      </div>

      {/* Compact Single-Row Filter Bar matching Reference + Expandable More Filters */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[230px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by candidate, requisition or offer code..."
              className="gob-input h-8 w-full rounded-lg pr-3 pl-9 text-xs"
            />
          </div>

          <select
            aria-label="Filter by Country"
            value={countryCode}
            onChange={(e) => {
              setCountryCode(e.target.value);
              setPage(1);
            }}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Country: All</option>
            {(facets?.countries ?? []).map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Pack"
            value={packName}
            onChange={(e) => {
              setPackName(e.target.value);
              setPage(1);
            }}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Pack: All</option>
            {(facets?.packs ?? []).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Location"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Location: All</option>
            {(facets?.locations ?? []).map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMoreFilters((v) => !v)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium',
              showMoreFilters
                ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                : 'border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]',
            )}
          >
            <SlidersHorizontal className="size-3.5 text-[var(--gob-gold)]" />
            More Filters
          </button>
        </div>

        {showMoreFilters && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 sm:grid-cols-3 lg:grid-cols-[repeat(6,minmax(0,1fr))_auto]">
            <select
              value={companyId}
              onChange={(e) => {
                setCompanyId(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Company: All</option>
              {(facets?.companies ?? []).map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={legalEntity}
              onChange={(e) => {
                setLegalEntity(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Legal Entity: All</option>
              {(facets?.legalEntities ?? []).map((le) => (
                <option key={le} value={le}>
                  {le}
                </option>
              ))}
            </select>
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Department: All</option>
              {(facets?.departments ?? []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={jobRole}
              onChange={(e) => {
                setJobRole(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Job Role: All</option>
              {(facets?.jobRoles ?? []).map((jr) => (
                <option key={jr} value={jr}>
                  {jr}
                </option>
              ))}
            </select>
            <select
              value={employeeType}
              onChange={(e) => {
                setEmployeeType(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Employee Type: All</option>
              {(facets?.employeeTypes ?? []).map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="">Status: All</option>
              {(facets?.statuses ?? []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleResetFilters}
              className="gob-btn-ghost inline-flex h-8 items-center justify-center gap-1 rounded-lg px-3 text-xs"
            >
              <RotateCcw className="size-3" />
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Candidate Table matching Reference Screenshot */}
      <section className="gob-panel overflow-hidden rounded-xl">
        {candidatesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="text-xs text-red-300">
              {candidatesQuery.error instanceof Error && candidatesQuery.error.message
                ? candidatesQuery.error.message
                : 'Could not load candidate assignments. Please check your connection and retry.'}
            </p>
            <button
              type="button"
              onClick={() => void candidatesQuery.refetch()}
              className="gob-btn-outline-gold mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <div className="gob-scrollbar overflow-x-auto">
            <table className="w-full min-w-[940px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  <th className="w-9 px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all candidates on page"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAll}
                      className="accent-[var(--gob-gold)]"
                    />
                  </th>
                  <th className="w-9 px-2 py-2.5 text-center">#</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (sortBy === 'candidate') {
                          setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        } else {
                          setSortBy('candidate');
                          setSortDir('asc');
                        }
                      }}
                      className="inline-flex items-center gap-1 hover:text-[var(--gob-gold-light)]"
                    >
                      Candidate
                      <ArrowUpDown className="size-3 opacity-70" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Requisition / Offer</th>
                  <th className="px-3 py-2.5">Country</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5 text-center">Offer Status</th>
                  <th className="px-3 py-2.5 text-center">Pack Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--gob-border)]">
                {candidatesQuery.isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx}>
                      <td colSpan={9} className="px-3 py-3">
                        <div className="h-7 animate-pulse rounded bg-[var(--gob-bg-card)]" />
                      </td>
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-[var(--gob-text-primary)]">
                        No candidates match your current view
                      </p>
                      <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
                        Candidates from Recruitment / ATS appear here automatically.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleResetFilters();
                          setTab('all');
                        }}
                        className="gob-btn-outline-gold mt-3 h-8 rounded-lg px-3.5 text-xs"
                      >
                        Show All Candidates
                      </button>
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => {
                    const isSelected = selectedIds.includes(row.candidateId);
                    const rowNumber = (page - 1) * pageSize + idx + 1;
                    return (
                      <tr
                        key={row.candidateId}
                        className={cn(
                          'transition-colors hover:bg-[var(--gob-bg-card-hover)]',
                          isSelected && 'bg-[var(--gob-gold-soft)]',
                        )}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.fullName}`}
                            checked={isSelected}
                            onChange={() => toggleSelectOne(row.candidateId)}
                            className="accent-[var(--gob-gold)]"
                          />
                        </td>

                        <td className="px-2 py-2.5 text-center font-mono text-[11px] text-[var(--gob-text-secondary)]">
                          {rowNumber}
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--gob-gold)] text-[11px] font-bold text-[#0B0B0D]">
                              {row.initials}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--gob-text-primary)]">
                                {row.fullName}
                              </p>
                              <p className="truncate text-[11px] text-[var(--gob-text-muted)]">
                                {row.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 font-mono text-[11px]">
                          <p className="text-[var(--gob-text-primary)]">
                            {row.requisitionCode ?? row.candidateCode}
                          </p>
                          <p className="text-[10px] text-[var(--gob-text-muted)]">
                            {row.offerNumber ?? '—'}
                          </p>
                        </td>

                        <td className="px-3 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-[var(--gob-text-primary)]">
                            <CountryFlagIcon countryCode={row.countryCode} />
                            <span>{row.countryName}</span>
                          </span>
                        </td>

                        <td className="px-3 py-2.5">
                          <p className="truncate max-w-[165px] text-[var(--gob-text-primary)]">
                            {row.position}
                          </p>
                          {row.department && (
                            <p className="text-[10px] text-[var(--gob-text-muted)]">
                              {row.department}
                            </p>
                          )}
                        </td>

                        <td className="px-3 py-2.5 text-center">
                          <OfferStatusPill status={row.offerStatus} />
                        </td>

                        <td className="px-3 py-2.5 text-center">
                          <PackStatusPill status={row.assignmentStatus} />
                        </td>

                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {row.assignmentId ? (
                              <>
                              <button
                                type="button"
                                title="HR Review — preview all stages"
                                onClick={() =>
                                  navigate(
                                    `${GLOBAL_ONBOARDING_ROUTES.hrReview}?assignmentId=${encodeURIComponent(row.assignmentId!)}`,
                                  )
                                }
                                className="flex size-7 items-center justify-center rounded-md text-[var(--gob-gold-light)] hover:bg-[var(--gob-gold-soft)]"
                              >
                                <ClipboardCheck className="size-4" />
                              </button>
                              <button
                                type="button"
                                title="View Assignment & Progress"
                                onClick={() => {
                                  setDetailRow(row);
                                  setDetailOpenReview(false);
                                  setDetailAssignmentId(row.assignmentId);
                                }}
                                className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-secondary)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-gold-light)]"
                              >
                                <Eye className="size-4" />
                              </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={!row.isEligible}
                                onClick={() =>
                                  setAssignDrawer({
                                    open: true,
                                    candidate: row,
                                    mode: 'assign',
                                  })
                                }
                                className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium disabled:opacity-40"
                              >
                                <UserPlus className="size-3" />
                                Assign Pack
                              </button>
                            )}

                            <button
                              type="button"
                              aria-label={`More actions for ${row.fullName}`}
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setMenuPos({
                                  top: Math.min(window.innerHeight - 190, rect.bottom + 4),
                                  left: Math.max(8, rect.right - 175),
                                });
                                setOpenMenuRow(row);
                              }}
                              className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-text-primary)]"
                            >
                              <MoreVertical className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer matching Reference */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-4 py-2.5 text-xs">
          <span className="text-[var(--gob-text-secondary)]">
            Showing {showingFrom} – {showingTo} of {totalCount} candidates
          </span>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="gob-btn-ghost flex size-7 items-center justify-center rounded-md disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="flex h-7 min-w-7 items-center justify-center rounded-md bg-[var(--gob-gold)] px-2 text-xs font-semibold text-[#0B0B0D]">
                {page}
              </span>
              <span className="px-1 text-[11px] text-[var(--gob-text-muted)]">/ {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="gob-btn-ghost flex size-7 items-center justify-center rounded-md disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
              <span>Rows per page</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="gob-input h-7 rounded-md px-2 text-[11px]"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Portal-mounted Overflow Menu */}
      {openMenuRow &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="menu"
            style={{ top: menuPos.top, left: menuPos.left }}
            onMouseLeave={() => setOpenMenuRow(null)}
            className="gob-theme fixed z-[9999] w-44 rounded-xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] p-1 shadow-2xl"
          >
            {openMenuRow.assignmentId ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const target = openMenuRow;
                    setOpenMenuRow(null);
                    if (!target.assignmentId) return;
                    navigate(
                      `${GLOBAL_ONBOARDING_ROUTES.hrReview}?assignmentId=${encodeURIComponent(target.assignmentId)}`,
                    );
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[var(--gob-gold-light)] hover:bg-[var(--gob-bg-card-hover)]"
                >
                  <ClipboardCheck className="size-3.5 text-[var(--gob-gold)]" />
                  HR Review (preview stages)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = openMenuRow;
                    setOpenMenuRow(null);
                    setDetailRow(target);
                    setDetailOpenReview(false);
                    setDetailAssignmentId(target.assignmentId);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
                >
                  <Eye className="size-3.5 text-[var(--gob-gold)]" />
                  View Assignment
                </button>
                {openMenuRow.assignmentStatus !== 'Completed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = openMenuRow;
                        setOpenMenuRow(null);
                        setAssignDrawer({ open: true, candidate: target, mode: 'reassign' });
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
                    >
                      <RefreshCw className="size-3.5 text-[var(--gob-gold)]" />
                      Reassign Pack
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const target = openMenuRow;
                        setOpenMenuRow(null);
                        if (!target.assignmentId) return;
                        try {
                          const res = await sendInviteMut.mutateAsync({
                            assignmentId: target.assignmentId,
                            isResend:
                              target.invitationStatus === 'Sent' ||
                              target.invitationStatus === 'Resent',
                          });
                          if (res.emailDeliveredToProvider) toast.success(res.message);
                          else toast.warning(res.message);
                        } catch (err) {
                          toast.error(
                            err instanceof Error ? err.message : 'Failed to send invitation.',
                          );
                        }
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
                    >
                      <Mail className="size-3.5 text-[var(--gob-gold)]" />
                      {openMenuRow.invitationStatus === 'Sent' ||
                      openMenuRow.invitationStatus === 'Resent'
                        ? 'Resend Invitation'
                        : 'Send Invitation'}
                    </button>
                  </>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const target = openMenuRow;
                  setOpenMenuRow(null);
                  setAssignDrawer({ open: true, candidate: target, mode: 'assign' });
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-gold-light)] hover:bg-[var(--gob-bg-card-hover)]"
              >
                <UserPlus className="size-3.5" />
                Assign Published Pack
              </button>
            )}
          </div>,
          document.body,
        )}

      {/* Right-Side Drawers */}
      <AssignPackDrawer
        open={assignDrawer.open}
        candidate={assignDrawer.candidate}
        mode={assignDrawer.mode}
        onClose={() => setAssignDrawer({ open: false, candidate: null, mode: 'assign' })}
      />

      <BulkAssignDrawer
        open={bulkOpen}
        candidates={selectedRows}
        onRemoveCandidate={(id) => setSelectedIds((prev) => prev.filter((x) => x !== id))}
        onClose={() => {
          setBulkOpen(false);
          setSelectedIds([]);
        }}
      />

      <DirectInviteDrawer
        open={directInviteOpen}
        onClose={() => setDirectInviteOpen(false)}
      />

      <AssignmentDetailDrawer
        assignmentId={detailAssignmentId}
        open={Boolean(detailAssignmentId)}
        openReviewOnMount={detailOpenReview}
        onClose={() => {
          setDetailAssignmentId(null);
          setDetailOpenReview(false);
          setDetailRow(null);
        }}
        onRequestReassign={() => {
          const target = detailRow;
          setDetailAssignmentId(null);
          setDetailOpenReview(false);
          if (target) {
            setAssignDrawer({ open: true, candidate: target, mode: 'reassign' });
          }
        }}
      />
    </GlobalOnboardingLayout>
  );
}
