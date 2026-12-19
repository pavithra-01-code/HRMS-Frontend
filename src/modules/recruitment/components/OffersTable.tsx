import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays } from 'date-fns';
import { Download, FileText, MoreHorizontal } from 'lucide-react';
import { useMemo, useState, type MouseEvent } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';

import {
  OFFER_ACTION_META,
  OFFER_STATUS_META,
  OFFER_STATUSES,
  type OfferAction,
} from '../constants/recruitment.constants';
import type { Offer } from '../types/recruitment.types';
import { actionsFor } from '../utils/offerActions';

const column = createColumnHelper<Offer>();
const STATUS_OPTIONS: Option[] = OFFER_STATUSES.map((status) => ({
  value: status,
  label: OFFER_STATUS_META[status].label,
}));

/** The menu lives in a portal, but React still bubbles its clicks to the row. */
const stopRowClick = (event: MouseEvent) => event.stopPropagation();

interface OffersTableProps {
  offers: Offer[];
  onOpen: (offer: Offer) => void;
  onAction: (offer: Offer, action: OfferAction) => void;
  onDownload: (offer: Offer) => void;
}

export function OffersTable({ offers, onOpen, onAction, onDownload }: OffersTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return offers.filter(
      (offer) =>
        (!status || offer.status === status) &&
        (!needle ||
          offer.candidate.fullName.toLowerCase().includes(needle) ||
          offer.jobTitle.toLowerCase().includes(needle) ||
          offer.code.toLowerCase().includes(needle)),
    );
  }, [offers, search, status]);

  const columns = useMemo(
    () => [
      column.accessor((offer) => offer.candidate.fullName, {
        id: 'candidate',
        header: 'Candidate',
        meta: { label: 'Candidate' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-48 items-center gap-3">
            <UserAvatar name={original.candidate.fullName} src={original.candidate.avatarUrl} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{original.candidate.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{original.code}</p>
            </div>
          </div>
        ),
      }),
      column.accessor('jobTitle', {
        header: 'Role',
        meta: { label: 'Role' },
        cell: ({ row: { original } }) => (
          <div className="min-w-44">
            <p className="truncate text-[13px] font-medium">{original.jobTitle}</p>
            <p className="truncate text-xs text-muted-foreground">
              {original.departmentName} · {original.location} · {original.grade}
            </p>
          </div>
        ),
      }),
      column.accessor('ctc', {
        header: 'Annual CTC',
        meta: { label: 'Annual CTC', cellClassName: 'text-[13px] tabular-nums whitespace-nowrap' },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{format.currency(original.ctc)}</p>
            <p className="text-xs text-muted-foreground">
              {original.variablePct > 0 ? `${original.variablePct}% variable` : 'All fixed'}
            </p>
          </div>
        ),
      }),
      column.accessor('joiningDate', {
        header: 'Joining',
        meta: { label: 'Joining', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ getValue }) => format.date(getValue()),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row: { original } }) => {
          const daysLeft =
            original.status === 'SENT' && original.expiresOn
              ? differenceInCalendarDays(new Date(original.expiresOn), new Date())
              : undefined;
          return (
            <div className="space-y-1">
              <StatusBadge
                tone={OFFER_STATUS_META[original.status].tone}
                label={OFFER_STATUS_META[original.status].label}
              />
              {daysLeft !== undefined && (
                <p
                  className={
                    daysLeft <= 2
                      ? 'text-[11px] font-medium text-warning'
                      : 'text-[11px] text-muted-foreground'
                  }
                >
                  {daysLeft < 0
                    ? 'Past validity'
                    : daysLeft === 0
                      ? 'Expires today'
                      : `Expires in ${daysLeft}d`}
                </p>
              )}
            </div>
          );
        },
      }),
      column.display({
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${original.candidate.fullName}'s offer`}
                onClick={stopRowClick}
              >
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48" onClick={stopRowClick}>
              <DropdownMenuItem onSelect={() => onOpen(original)}>
                <FileText aria-hidden />
                View letter
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDownload(original)}>
                <Download aria-hidden />
                Download PDF
              </DropdownMenuItem>
              {actionsFor(original).length > 0 && <DropdownMenuSeparator />}
              {actionsFor(original).map((action) => {
                const meta = OFFER_ACTION_META[action];
                const Icon = meta.icon;
                return (
                  <DropdownMenuItem
                    key={action}
                    variant={meta.destructive ? 'destructive' : 'default'}
                    onSelect={() => onAction(original, action)}
                  >
                    <Icon aria-hidden />
                    {meta.label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }),
    ],
    [format, onAction, onDownload, onOpen],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(row) => row.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={FileText}
          title="No offers yet"
          description="Create an offer for a shortlisted candidate to see it here."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search candidate, role or ID" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
