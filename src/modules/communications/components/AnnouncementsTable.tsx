import { createColumnHelper } from '@tanstack/react-table';
import { CalendarClock, Eye, Megaphone, Pin, PinOff } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { UserAvatar } from '@/components/common/UserAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';

import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_CATEGORY_OPTIONS,
  ANNOUNCEMENT_STATUS_META,
  ANNOUNCEMENT_STATUS_OPTIONS,
} from '../constants/communications.constants';
import type { Announcement } from '../types/communications.types';
import { byPinnedThenNewest, readRate } from '../utils/communicationStats';

const column = createColumnHelper<Announcement>();

/** yyyy-MM of the publish date, used by the month filter. */
const monthOf = (announcement: Announcement) => announcement.publishAt.slice(0, 7);

interface AnnouncementsTableProps {
  announcements: Announcement[];
  onOpen: (announcement: Announcement) => void;
  onTogglePin: (announcement: Announcement) => void;
}

/** Every announcement, pinned first, with search, filters, sort and the grid/table switch. */
export function AnnouncementsTable({
  announcements,
  onOpen,
  onTogglePin,
}: AnnouncementsTableProps) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [category, setCategory] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [audience, setAudience] = useState<string>();
  const [month, setMonth] = useState<string>();

  const audienceOptions: Option[] = [...new Set(announcements.map((item) => item.audience))]
    .sort()
    .map((value) => ({ value, label: value }));
  const monthOptions: Option[] = [...new Set(announcements.map(monthOf))]
    .sort()
    .reverse()
    .map((value) => ({ value, label: format.pattern(`${value}-01`, 'MMMM yyyy') }));

  const needle = query.trim().toLowerCase();
  const visible = announcements
    .filter(
      (item) =>
        (!category || item.category === category) &&
        (!status || item.status === status) &&
        (!audience || item.audience === audience) &&
        (!month || monthOf(item) === month) &&
        `${item.title} ${item.body} ${item.author} ${item.audience}`.toLowerCase().includes(needle),
    )
    .sort(byPinnedThenNewest);

  const columns = useMemo(
    () => [
      column.accessor('title', {
        header: 'Announcement',
        meta: { label: 'Announcement' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <span className="block max-w-80 min-w-48 whitespace-normal sm:min-w-60">
            <span className="flex items-start gap-1.5">
              {original.pinned && (
                <Pin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-label="Pinned" />
              )}
              <span className="line-clamp-2 font-semibold">{original.title}</span>
            </span>
            <span className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              {original.body}
            </span>
          </span>
        ),
      }),
      column.accessor((item) => ANNOUNCEMENT_CATEGORY_META[item.category].label, {
        id: 'category',
        header: 'Category',
        meta: { label: 'Category' },
        cell: ({ row: { original } }) => {
          const meta = ANNOUNCEMENT_CATEGORY_META[original.category];
          return <StatusBadge tone={meta.tone} label={meta.label} dot={false} />;
        },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={ANNOUNCEMENT_STATUS_META[getValue()].tone}
            label={ANNOUNCEMENT_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor('audience', {
        header: 'Audience',
        meta: { label: 'Audience' },
        cell: ({ row: { original } }) => (
          <span className="text-[13px]">
            <span className="block truncate">{original.audience}</span>
            <span className="block text-xs text-muted-foreground">
              {format.number(original.audienceSize)} people
            </span>
          </span>
        ),
      }),
      column.accessor('publishAt', {
        header: 'Publish date',
        meta: { label: 'Publish date', cellClassName: 'whitespace-nowrap' },
        cell: ({ row: { original } }) => (
          <span className="inline-flex items-center gap-1 text-[13px]">
            {original.status === 'SCHEDULED' && (
              <CalendarClock className="size-3.5 text-muted-foreground" aria-hidden />
            )}
            {format.dateTime(original.publishAt)}
          </span>
        ),
      }),
      column.accessor(readRate, {
        id: 'readRate',
        header: 'Read rate',
        meta: { label: 'Read rate' },
        cell: ({ row: { original } }) => {
          if (original.status === 'SCHEDULED') {
            return <span className="text-xs text-muted-foreground">Not sent yet</span>;
          }
          const rate = readRate(original);
          return (
            <ProgressCell
              value={rate}
              label={`${original.title} read rate`}
              fillClassName={TONE_STYLES[ANNOUNCEMENT_CATEGORY_META[original.category].tone].solid}
            >
              <span className="whitespace-nowrap tabular-nums">
                {format.number(original.readCount)} read
              </span>
            </ProgressCell>
          );
        },
      }),
      column.accessor('author', {
        header: 'Author',
        meta: { label: 'Author' },
        cell: ({ row: { original } }) => (
          <span className="flex min-w-0 items-center gap-2">
            <UserAvatar name={original.author} src={original.authorAvatarUrl} size="sm" />
            <span className="truncate text-[13px]">{original.author}</span>
          </span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.title}
            actions={[
              { label: 'View', icon: Eye, onSelect: () => onOpen(original) },
              {
                label: original.pinned ? 'Unpin' : 'Pin to top',
                icon: original.pinned ? PinOff : Pin,
                onSelect: () => onTogglePin(original),
                permission: PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS,
              },
            ]}
          />
        ),
      }),
    ],
    [format, onOpen, onTogglePin],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(item) => item.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={Megaphone}
          title="No announcements match"
          description="Clear the search or filters to see every announcement."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={
            <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search announcements" />
          }
          filters={
            <FilterPanel
              activeCount={[category, status, audience, month].filter(Boolean).length}
              onReset={() => {
                setCategory(undefined);
                setStatus(undefined);
                setAudience(undefined);
                setMonth(undefined);
                setQuery('');
                setSearchKey((key) => key + 1);
              }}
            >
              <FilterSelect
                label="Categories"
                value={category}
                options={ANNOUNCEMENT_CATEGORY_OPTIONS}
                onChange={setCategory}
              />
              <FilterSelect
                label="Statuses"
                value={status}
                options={ANNOUNCEMENT_STATUS_OPTIONS}
                onChange={setStatus}
              />
              <FilterSelect
                label="Audiences"
                value={audience}
                options={audienceOptions}
                onChange={setAudience}
              />
              <FilterSelect
                label="Months"
                value={month}
                options={monthOptions}
                onChange={setMonth}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}
