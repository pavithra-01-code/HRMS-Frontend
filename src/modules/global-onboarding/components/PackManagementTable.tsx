import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowUpDown,
  Copy,
  Eye,
  FileClock,
  History,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';

import { cn } from '@/utils/cn';

import type { GobConfigurationSummary } from '../types/globalOnboarding.types';
import { CountryFlagIcon, PackStatusBadge } from './PackStatusBadge';

interface PackManagementTableProps {
  packs: GobConfigurationSummary[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  canConfigure: boolean;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSort: (column: string) => void;
  onRetry: () => void;
  onPreview: (pack: GobConfigurationSummary) => void;
  onClone: (pack: GobConfigurationSummary) => void;
  onEdit: (pack: GobConfigurationSummary) => void;
  onVersions: (pack: GobConfigurationSummary) => void;
  onAudit: (pack: GobConfigurationSummary) => void;
  onArchive: (pack: GobConfigurationSummary) => void;
  onRestore: (pack: GobConfigurationSummary) => void;
  onDeleteDraft: (pack: GobConfigurationSummary) => void;
  onCreatePack: () => void;
  onImportTemplate: () => void;
}

function formatTimestamp(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '—';
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
  } catch {
    return '—';
  }
}

function formatVersion(pack: GobConfigurationSummary): string {
  if (pack.publishedVersionNumber) return `v${pack.publishedVersionNumber}.0`;
  return `v${pack.currentVersionNumber}.0`;
}

export function PackManagementTable({
  packs,
  isLoading,
  isError,
  errorMessage,
  canConfigure,
  sortBy,
  sortDir,
  onSort,
  onRetry,
  onPreview,
  onClone,
  onEdit,
  onVersions,
  onAudit,
  onArchive,
  onRestore,
  onDeleteDraft,
  onCreatePack,
  onImportTemplate,
}: PackManagementTableProps) {
  const [openMenuPack, setOpenMenuPack] = useState<GobConfigurationSummary | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuPack) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuPack(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenuPack(null);
    }
    function handleScroll() {
      setOpenMenuPack(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [openMenuPack]);

  function openRowMenu(e: React.MouseEvent<HTMLButtonElement>, pack: GobConfigurationSummary) {
    if (openMenuPack?.id === pack.id) {
      setOpenMenuPack(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const width = 188;
    const height = 250;
    const openUp = window.innerHeight - rect.bottom < height + 12;
    setMenuPos({
      top: openUp ? Math.max(8, rect.top - height - 4) : rect.bottom + 4,
      left: Math.max(8, Math.min(window.innerWidth - width - 8, rect.right - width)),
    });
    setOpenMenuPack(pack);
  }

  function renderSortButton(col: string, label: string) {
    const active = sortBy === col;
    return (
      <button
        type="button"
        onClick={() => onSort(col)}
        className={cn(
          'inline-flex items-center gap-1 text-left text-[11px] font-medium tracking-wide transition-colors hover:text-[var(--gob-gold-light)]',
          active ? 'text-[var(--gob-gold-light)]' : 'text-[var(--gob-text-secondary)]',
        )}
      >
        <span>{label}</span>
        <ArrowUpDown
          className={cn(
            'size-3 transition-opacity',
            active ? 'opacity-100 text-[var(--gob-gold)]' : 'opacity-45',
            active && sortDir === 'desc' && 'rotate-180',
          )}
        />
      </button>
    );
  }

  if (isError) {
    return (
      <div className="gob-panel flex flex-col items-center justify-center rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-red-300">
          Failed to load onboarding packs
        </p>
        <p className="mt-1 max-w-md text-xs text-[var(--gob-text-secondary)]">
          {errorMessage || 'An unexpected error occurred while fetching onboarding packs.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="gob-btn-outline-gold mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium"
        >
          <RefreshCw className="size-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="gob-panel overflow-hidden rounded-xl">
      <div className="gob-scrollbar overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]">
              <th className="w-[21%] px-3.5 py-2.5">{renderSortButton('name', 'Pack Name')}</th>
              <th className="w-[13%] px-3 py-2.5">{renderSortButton('code', 'Pack Code')}</th>
              <th className="w-[10%] px-3 py-2.5">{renderSortButton('country', 'Country')}</th>
              <th className="w-[12%] px-3 py-2.5 text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Company
              </th>
              <th className="w-[6%] px-3 py-2.5 text-center">
                {renderSortButton('stages', 'Stages')}
              </th>
              <th className="w-[9%] px-3 py-2.5 text-center">
                {renderSortButton('status', 'Status')}
              </th>
              <th
                className="w-[7%] px-3 py-2.5 text-center text-[11px] font-medium text-[var(--gob-text-secondary)]"
                title="Candidate assignment count (connects in Runtime Assignment phase)"
              >
                Assigned
              </th>
              <th className="w-[13%] px-3 py-2.5">
                {renderSortButton('updated', 'Last Updated')}
              </th>
              <th className="w-[10%] px-3 py-2.5 text-right text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--gob-border)] text-xs">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="bg-[var(--gob-bg-panel)]">
                  <td colSpan={9} className="px-3.5 py-2.5">
                    <div className="h-7 animate-pulse rounded-md bg-[var(--gob-bg-card)]" />
                  </td>
                </tr>
              ))
            ) : packs.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-10 text-center">
                  <div className="mx-auto flex max-w-md flex-col items-center">
                    <div className="gob-icon-badge mb-2.5 flex size-9 items-center justify-center rounded-xl">
                      <Layers className="size-4" />
                    </div>
                    <p className="text-sm font-medium text-[var(--gob-text-primary)]">
                      No onboarding packs match your current filters
                    </p>
                    <p className="mt-1 text-xs text-[var(--gob-text-secondary)]">
                      Create a new pack, import a template, or use one of the starter packs below.
                    </p>
                    {canConfigure && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={onCreatePack}
                          className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs"
                        >
                          <Plus className="size-3.5" />
                          Create New Pack
                        </button>
                        <button
                          type="button"
                          onClick={onImportTemplate}
                          className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                        >
                          <Upload className="size-3.5" />
                          Import Template
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              packs.map((pack) => {
                const isArchived = pack.status.toLowerCase() === 'archived';
                return (
                  <tr
                    key={pack.id}
                    className={cn(
                      'group transition-colors hover:bg-[var(--gob-bg-card-hover)]',
                      isArchived ? 'bg-[var(--gob-bg-primary)]/70 opacity-75' : 'bg-[var(--gob-bg-panel)]',
                    )}
                  >
                    {/* Pack Name */}
                    <td className="px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onEdit(pack)}
                        className="flex min-w-0 items-center gap-2.5 text-left"
                      >
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold)]">
                          <Layers className="size-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--gob-text-primary)] group-hover:text-[var(--gob-gold-light)]">
                            {pack.name}
                          </p>
                          {(pack.legalEntityName || pack.employeeTypeScope) && (
                            <p className="truncate text-[10px] text-[var(--gob-text-muted)]">
                              {[pack.legalEntityName, pack.employeeTypeScope]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      </button>
                    </td>

                    {/* Pack Code */}
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--gob-text-secondary)]">
                      {pack.code}
                    </td>

                    {/* Country */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <CountryFlagIcon countryCode={pack.countryCode} />
                        <span className="truncate text-[var(--gob-text-primary)]">
                          {pack.countryName}
                        </span>
                      </div>
                    </td>

                    {/* Company */}
                    <td className="px-3 py-2.5">
                      <span className="block truncate text-[var(--gob-text-secondary)]" title={pack.companyName}>
                        {pack.companyName}
                      </span>
                    </td>

                    {/* Stages */}
                    <td
                      className="px-3 py-2.5 text-center font-medium tabular-nums text-[var(--gob-text-primary)]"
                      title={`${pack.activeStageCount} active of ${pack.totalStageCount} total stages`}
                    >
                      {pack.totalStageCount}
                    </td>

                    {/* Status */}
                    <td className="px-3 py-2.5 text-center">
                      <PackStatusBadge status={pack.status} />
                    </td>

                    {/* Assigned */}
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {pack.assignedCandidateCount !== null ? (
                        <span className="font-medium text-[var(--gob-text-primary)]">
                          {pack.assignedCandidateCount}
                        </span>
                      ) : (
                        <span
                          className="cursor-help text-[11px] text-[var(--gob-text-muted)]"
                          title="Candidate pack assignment tracking is not yet connected"
                        >
                          —
                        </span>
                      )}
                    </td>

                    {/* Last Updated */}
                    <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-[var(--gob-text-secondary)]">
                      {formatTimestamp(pack.modifiedOrCreatedUtc)}
                    </td>

                    {/* Compact Icon Actions */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPreview(pack)}
                          title="Preview Flow"
                          aria-label={`Preview ${pack.name}`}
                          className="flex size-7 items-center justify-center rounded-md text-[var(--gob-gold-secondary)] transition-colors hover:bg-[var(--gob-gold-soft)] hover:text-[var(--gob-gold-light)]"
                        >
                          <Eye className="size-3.5" />
                        </button>

                        {canConfigure && (
                          <>
                            <button
                              type="button"
                              onClick={() => onClone(pack)}
                              title="Clone Pack"
                              aria-label={`Clone ${pack.name}`}
                              className="flex size-7 items-center justify-center rounded-md text-[var(--gob-gold-secondary)] transition-colors hover:bg-[var(--gob-gold-soft)] hover:text-[var(--gob-gold-light)]"
                            >
                              <Copy className="size-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onEdit(pack)}
                              title="Configure Flow"
                              aria-label={`Configure ${pack.name}`}
                              className="flex size-7 items-center justify-center rounded-md text-[var(--gob-gold-secondary)] transition-colors hover:bg-[var(--gob-gold-soft)] hover:text-[var(--gob-gold-light)]"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={(e) => openRowMenu(e, pack)}
                          title="More actions"
                          aria-label={`More actions for ${pack.name}`}
                          className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-secondary)] transition-colors hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)]"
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

      {/* Portal-mounted Row More Menu */}
      {openMenuPack &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: menuPos.top, left: menuPos.left }}
            className="gob-theme fixed z-[9999] w-48 rounded-xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] p-1.5 shadow-2xl"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenuPack;
                setOpenMenuPack(null);
                onPreview(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Eye className="size-3.5 text-[var(--gob-gold)]" />
              Preview Pack
            </button>

            {canConfigure && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = openMenuPack;
                  setOpenMenuPack(null);
                  onEdit(target);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
              >
                <Pencil className="size-3.5 text-[var(--gob-gold)]" />
                Configure Flow
              </button>
            )}

            {canConfigure && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = openMenuPack;
                  setOpenMenuPack(null);
                  onClone(target);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
              >
                <Copy className="size-3.5 text-[var(--gob-text-secondary)]" />
                Clone Pack
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenuPack;
                setOpenMenuPack(null);
                onVersions(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <FileClock className="size-3.5 text-[var(--gob-text-secondary)]" />
              Version History
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenuPack;
                setOpenMenuPack(null);
                onAudit(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <History className="size-3.5 text-[var(--gob-text-secondary)]" />
              Audit History
            </button>

            {canConfigure && (
              <>
                <div className="my-1 border-t border-[var(--gob-border)]" />
                {openMenuPack.status.toLowerCase() === 'archived' ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const target = openMenuPack;
                      setOpenMenuPack(null);
                      onRestore(target);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-emerald-300 hover:bg-emerald-500/10"
                  >
                    <ArchiveRestore className="size-3.5" />
                    Restore Pack
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const target = openMenuPack;
                      setOpenMenuPack(null);
                      onArchive(target);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-amber-300 hover:bg-amber-500/10"
                  >
                    <Archive className="size-3.5" />
                    Archive Pack
                  </button>
                )}

                {openMenuPack.status.toLowerCase() === 'draft' &&
                  !openMenuPack.publishedVersionNumber && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        const target = openMenuPack;
                        setOpenMenuPack(null);
                        onDeleteDraft(target);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="size-3.5" />
                      Delete Draft
                    </button>
                  )}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
