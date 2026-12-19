import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays } from 'date-fns';
import { BellRing, Ban, FileSignature, MoreHorizontal } from 'lucide-react';
import { useMemo, useState, type MouseEvent } from 'react';

import { EnvelopeSignersStack } from './EnvelopeSignersStack';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';

import { ENVELOPE_STATUS_META, ENVELOPE_STATUSES } from '../constants/documents.constants';
import type { Envelope } from '../types/documents.types';
import { signedCount } from '../utils/envelopes';

const column = createColumnHelper<Envelope>();
const STATUS_OPTIONS: Option[] = ENVELOPE_STATUSES.map((status) => ({
  value: status,
  label: ENVELOPE_STATUS_META[status].label,
}));

/** The menu lives in a portal, but React still bubbles its clicks to the row. */
const stopRowClick = (event: MouseEvent) => event.stopPropagation();

const QUEUES = ['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'] as const;
type Queue = (typeof QUEUES)[number];
const QUEUE_LABELS: Record<Queue, string> = {
  ALL: 'All',
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
};

function queueOf(envelope: Envelope): Exclude<Queue, 'ALL'> | null {
  if (envelope.status === 'COMPLETED') return 'COMPLETED';
  if (envelope.status !== 'OUT_FOR_SIGNATURE') return null;
  const started = envelope.signers.some(
    (signer) => signer.status === 'SIGNED' || signer.status === 'VIEWED',
  );
  return started ? 'IN_PROGRESS' : 'PENDING';
}

interface EnvelopesTableProps {
  envelopes: Envelope[];
  onOpen: (envelope: Envelope) => void;
  onRemind: (envelope: Envelope) => void;
  onVoid: (envelope: Envelope) => void;
}

export function EnvelopesTable({ envelopes, onOpen, onRemind, onVoid }: EnvelopesTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [queue, setQueue] = useState<Queue>('ALL');

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return envelopes.filter(
      (envelope) =>
        (queue === 'ALL' || queueOf(envelope) === queue) &&
        (!status || envelope.status === status) &&
        (!needle ||
          envelope.title.toLowerCase().includes(needle) ||
          envelope.signers.some((signer) => signer.fullName.toLowerCase().includes(needle))),
    );
  }, [envelopes, search, status, queue]);

  const columns = useMemo(
    () => [
      column.accessor('title', {
        header: 'Request',
        meta: { label: 'Request' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-56 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileSignature className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{original.title}</p>
              <p className="truncate text-xs text-muted-foreground">{original.documentName}</p>
            </div>
          </div>
        ),
      }),
      column.display({
        id: 'signers',
        header: 'Signers',
        meta: { label: 'Signers', headerClassName: 'min-w-40' },
        cell: ({ row: { original } }) => {
          const signed = signedCount(original);
          return (
            <div className="flex items-center gap-3">
              <EnvelopeSignersStack signers={original.signers} max={3} />
              <ProgressCell
                value={(signed / original.signers.length) * 100}
                label={`${original.title} signing progress`}
                fillClassName="bg-success"
              >
                <span className="whitespace-nowrap">
                  {signed} of {original.signers.length} signed
                </span>
              </ProgressCell>
            </div>
          );
        },
      }),
      column.accessor('sentAt', {
        header: 'Sent',
        meta: { label: 'Sent', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p>{format.date(original.sentAt)}</p>
            <p className="text-xs text-muted-foreground">by {original.sentBy}</p>
          </div>
        ),
      }),
      column.accessor('dueOn', {
        header: 'Due',
        meta: { label: 'Due', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ row: { original } }) => {
          const overdue =
            original.status === 'OUT_FOR_SIGNATURE' &&
            differenceInCalendarDays(new Date(original.dueOn), new Date()) < 0;
          return (
            <span className={overdue ? 'font-medium text-destructive' : undefined}>
              {format.date(original.dueOn)}
            </span>
          );
        },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={ENVELOPE_STATUS_META[getValue()].tone}
            label={ENVELOPE_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.display({
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) =>
          original.status === 'OUT_FOR_SIGNATURE' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${original.title}`}
                  onClick={stopRowClick}
                >
                  <MoreHorizontal aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={stopRowClick}>
                <DropdownMenuItem onSelect={() => onRemind(original)}>
                  <BellRing aria-hidden />
                  Send reminder
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={() => onVoid(original)}>
                  <Ban aria-hidden />
                  Void request
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ),
      }),
    ],
    [format, onRemind, onVoid],
  );

  return (
    <div className="min-w-0 space-y-3">
      <Tabs value={queue} onValueChange={(value) => setQueue(value as Queue)}>
        <TabsList>
          {QUEUES.map((item) => (
            <TabsTrigger key={item} value={item}>
              {QUEUE_LABELS[item]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        onRowClick={onOpen}
        empty={
          <EmptyState
            icon={FileSignature}
            title="No signature requests"
            description="Send a document for e-signature to track it here."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput onSearch={setSearch} placeholder="Search requests or signers" />}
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
    </div>
  );
}
