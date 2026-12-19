import { createColumnHelper } from '@tanstack/react-table';
import { ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { STATUS_TONE_FILL } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import type { Option } from '@/types/common/common.types';

import {
  RISK_DRIVER_LABELS,
  RISK_LEVEL_META,
  RISK_LEVEL_OPTIONS,
} from '../constants/analytics.constants';
import type { AttritionRisk } from '../types/analytics.types';
import { riskLevel } from '../utils/forecast';

const column = createColumnHelper<AttritionRisk>();

export function AttritionRiskTable({ risks }: { risks: readonly AttritionRisk[] }) {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<string>();
  const [department, setDepartment] = useState<string>();

  const departments: Option[] = useMemo(
    () =>
      [...new Set(risks.map((risk) => risk.department))]
        .sort()
        .map((name) => ({ value: name, label: name })),
    [risks],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return risks.filter(
      (risk) =>
        (!level || riskLevel(risk.score) === level) &&
        (!department || risk.department === department) &&
        (!needle || risk.employee.fullName.toLowerCase().includes(needle)),
    );
  }, [risks, search, level, department]);

  const columns = useMemo(
    () => [
      column.accessor((risk) => risk.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-48"
            name={original.employee.fullName}
            avatarUrl={original.employee.avatarUrl}
            subtitle={`${original.employee.code} · ${original.designation}`}
          />
        ),
      }),
      column.accessor('department', {
        header: 'Department',
        meta: { label: 'Department', cellClassName: 'text-[13px] whitespace-nowrap' },
      }),
      column.accessor('tenureYears', {
        header: 'Tenure',
        meta: { label: 'Tenure', cellClassName: 'text-[13px] tabular-nums whitespace-nowrap' },
        cell: ({ getValue }) => `${getValue()} yrs`,
      }),
      column.accessor('score', {
        header: 'Risk',
        meta: { label: 'Risk' },
        cell: ({ getValue }) => {
          const meta = RISK_LEVEL_META[riskLevel(getValue())];
          return (
            <ProgressCell
              value={getValue()}
              label="Risk score"
              fillClassName={STATUS_TONE_FILL[meta.tone]}
              center={getValue()}
            >
              <StatusBadge tone={meta.tone} label={meta.label} />
            </ProgressCell>
          );
        },
      }),
      column.accessor('drivers', {
        header: 'Drivers',
        enableSorting: false,
        meta: { label: 'Drivers' },
        cell: ({ getValue }) =>
          getValue().length ? (
            <div className="flex min-w-56 flex-wrap gap-1">
              {getValue().map((driver) => (
                <StatusBadge
                  key={driver}
                  tone="neutral"
                  label={RISK_DRIVER_LABELS[driver]}
                  dot={false}
                  className="h-5 px-2 text-[11px]"
                />
              ))}
            </div>
          ) : (
            <span className="text-[13px] text-muted-foreground">No signals</span>
          ),
      }),
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(risk) => risk.id}
      empty={
        <EmptyState
          icon={ShieldAlert}
          title="Nobody matches"
          description="Clear the search or filters."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search people" />}
          filters={
            <>
              <FilterSelect
                label="Risk levels"
                value={level}
                options={RISK_LEVEL_OPTIONS}
                onChange={setLevel}
              />
              <FilterSelect
                label="Departments"
                value={department}
                options={departments}
                onChange={setDepartment}
              />
            </>
          }
        />
      )}
    />
  );
}
