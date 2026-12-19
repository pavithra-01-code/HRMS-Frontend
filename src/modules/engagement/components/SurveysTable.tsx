import { createColumnHelper } from '@tanstack/react-table';
import { BellRing, ClipboardList, EyeOff, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  SURVEY_STATUS_META,
  SURVEY_STATUS_OPTIONS,
  SURVEY_TYPE_META,
} from '../constants/engagement.constants';
import type { Survey } from '../types/engagement.types';
import { percentOf } from '../utils/enps';

const column = createColumnHelper<Survey>();

interface SurveysTableProps {
  surveys: Survey[];
  onRemind: (survey: Survey) => void;
  onClose: (survey: Survey) => void;
}

export function SurveysTable({ surveys, onRemind, onClose }: SurveysTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return surveys.filter(
      (survey) =>
        (!status || survey.status === status) &&
        (!needle || survey.title.toLowerCase().includes(needle)),
    );
  }, [surveys, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('title', {
        header: 'Survey',
        meta: { label: 'Survey' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold">
              {original.title}
              {original.anonymous && (
                <EyeOff className="size-3.5 text-muted-foreground" aria-label="Anonymous" />
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {SURVEY_TYPE_META[original.type].label} · {original.questions} questions ·{' '}
              {original.audience}
            </p>
          </div>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={SURVEY_STATUS_META[getValue()].tone}
            label={SURVEY_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor((survey) => percentOf(survey.responded, survey.invited), {
        id: 'responses',
        header: 'Responses',
        meta: { label: 'Responses' },
        cell: ({ row: { original } }) =>
          original.status === 'SCHEDULED' ? (
            <span className="text-[13px] text-muted-foreground">{original.invited} invited</span>
          ) : (
            <ProgressCell
              value={percentOf(original.responded, original.invited)}
              label={`${original.title} response rate`}
            >
              <span className="whitespace-nowrap tabular-nums">
                {original.responded} of {original.invited}
              </span>
            </ProgressCell>
          ),
      }),
      column.accessor('opensOn', {
        header: 'Window',
        meta: { label: 'Window', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p>
              {format.date(original.opensOn)} – {format.date(original.closesOn)}
            </p>
            <p className="text-xs text-muted-foreground">
              {original.status === 'SCHEDULED'
                ? 'Opens automatically'
                : original.status === 'LIVE'
                  ? 'Closes automatically'
                  : 'Results final'}
            </p>
          </div>
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          if (original.status !== 'LIVE') return null;
          const actions: RowAction[] = [
            {
              label: 'Remind non-responders',
              icon: BellRing,
              onSelect: () => onRemind(original),
              permission: PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS,
            },
            {
              label: 'Close survey',
              icon: Lock,
              onSelect: () => onClose(original),
              permission: PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS,
              destructive: true,
            },
          ];
          return <DataTableRowActions label={original.title} actions={actions} />;
        },
      }),
    ],
    [format, onRemind, onClose],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(survey) => survey.id}
      empty={
        <EmptyState
          icon={ClipboardList}
          title="No surveys match"
          description="Clear the search or status filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search surveys" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={SURVEY_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
