import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays } from 'date-fns';
import { Building2, Download, Eye, FileSignature, FolderOpen, MoreHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { CategoryTag } from '@/components/common/CategoryTag';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';
import { formatFileSize } from '@/utils/format/formatFileSize';

import {
  DOCUMENT_CATEGORY_META,
  EXPIRY_WARNING_DAYS,
  type DocumentCategory,
} from '../constants/documents.constants';
import type { HrDocument } from '../types/documents.types';
import { CategoryTiles } from './CategoryTiles';
import { FileKindIcon } from './FileKindIcon';

const column = createColumnHelper<HrDocument>();
const OWNER_FILTERS = { COMPANY: 'COMPANY', EMPLOYEE: 'EMPLOYEE' } as const;
const OWNER_OPTIONS: Option[] = [
  { value: OWNER_FILTERS.COMPANY, label: 'Company-wide' },
  { value: OWNER_FILTERS.EMPLOYEE, label: 'Employee files' },
];

function Expiry({ expiresOn }: { expiresOn?: string }) {
  const format = useFormatters();
  if (!expiresOn) return <span className="text-muted-foreground">No expiry</span>;
  const days = differenceInCalendarDays(new Date(expiresOn), new Date());
  return (
    <div>
      <p>{format.date(expiresOn)}</p>
      {days < 0 ? (
        <StatusBadge tone="danger" label="Expired" className="mt-1 h-5" />
      ) : (
        days <= EXPIRY_WARNING_DAYS && (
          <StatusBadge tone="warning" label={`In ${days} days`} className="mt-1 h-5" />
        )
      )}
    </div>
  );
}

interface DocumentLibraryTableProps {
  documents: HrDocument[];
  onView: (document: HrDocument) => void;
  onRequestSignature: (document: HrDocument) => void;
}

export function DocumentLibraryTable({
  documents,
  onView,
  onRequestSignature,
}: DocumentLibraryTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<DocumentCategory>();
  const [owner, setOwner] = useState<string>();

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return documents.filter(
      (document) =>
        (!category || document.category === category) &&
        (!owner || (owner === OWNER_FILTERS.COMPANY) === !document.owner) &&
        (!needle ||
          document.name.toLowerCase().includes(needle) ||
          document.owner?.fullName.toLowerCase().includes(needle)),
    );
  }, [documents, search, category, owner]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Document',
        meta: { label: 'Document' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-56 items-center gap-3">
            <FileKindIcon kind={original.kind} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{original.name}</p>
              <p className="text-xs text-muted-foreground">{formatFileSize(original.sizeBytes)}</p>
            </div>
          </div>
        ),
      }),
      column.accessor('category', {
        header: 'Category',
        meta: { label: 'Category' },
        cell: ({ getValue }) => {
          const meta = DOCUMENT_CATEGORY_META[getValue()];
          return <CategoryTag label={meta.label} icon={meta.icon} tone={meta.tone} />;
        },
      }),
      column.display({
        id: 'owner',
        header: 'Belongs to',
        meta: { label: 'Belongs to' },
        cell: ({ row: { original } }) =>
          original.owner ? (
            <PersonCell
              name={original.owner.fullName}
              avatarUrl={original.owner.avatarUrl}
              subtitle={original.owner.code}
              size="sm"
            />
          ) : (
            <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-muted">
                <Building2 className="size-3.5" aria-hidden />
              </span>
              Company-wide
            </span>
          ),
      }),
      column.accessor('uploadedAt', {
        header: 'Uploaded',
        meta: { label: 'Uploaded', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p>{format.date(original.uploadedAt)}</p>
            <p className="text-xs text-muted-foreground">by {original.uploadedBy}</p>
          </div>
        ),
      }),
      column.accessor('expiresOn', {
        header: 'Expiry',
        meta: { label: 'Expiry', cellClassName: 'text-[13px]' },
        cell: ({ getValue }) => <Expiry expiresOn={getValue()} />,
      }),
      column.display({
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${original.name}`}>
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onView(original)}>
                <Eye aria-hidden />
                View
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => notify.info(`Downloading ${original.name}`)}>
                <Download aria-hidden />
                Download
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onRequestSignature(original)}>
                <FileSignature aria-hidden />
                Request signature
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }),
    ],
    [format, onView, onRequestSignature],
  );

  return (
    <div className="space-y-4">
      <CategoryTiles documents={documents} selected={category} onSelect={setCategory} />
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        empty={
          <EmptyState
            icon={FolderOpen}
            title="No documents found"
            description="Try another category, search or filter."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput onSearch={setSearch} placeholder="Search files or people" />}
            filters={
              <FilterSelect
                label="Owners"
                value={owner}
                options={OWNER_OPTIONS}
                onChange={setOwner}
              />
            }
          />
        )}
      />
    </div>
  );
}
