import { createColumnHelper } from '@tanstack/react-table';
import { Check, Eye, Pencil, Puzzle, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import { COMPONENT_TYPE_META, COMPONENT_TYPE_OPTIONS } from '../constants/payroll.constants';
import { ACTIVE_META } from '../constants/time.constants';
import type { SalaryComponent } from '../types/payroll.types';

const column = createColumnHelper<SalaryComponent>();

function YesNo({ value, label }: { value: boolean; label: string }) {
  return value ? (
    <Check className="size-4 text-success" aria-label={`${label}: yes`} />
  ) : (
    <X className="size-4 text-muted-foreground" aria-label={`${label}: no`} />
  );
}

interface ComponentsTableProps {
  components: SalaryComponent[];
  onEdit: (component: SalaryComponent) => void;
}

export function ComponentsTable({ components, onEdit }: ComponentsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return components.filter(
      (component) =>
        (!type || component.type === type) &&
        (!needle ||
          component.name.toLowerCase().includes(needle) ||
          component.code.toLowerCase().includes(needle)),
    );
  }, [components, search, type]);

  const columns = useMemo(() => {
    const ruleOf = (component: SalaryComponent) => {
      switch (component.calculation) {
        case 'FIXED':
          return `${format.currency(component.value)} / month`;
        case 'PERCENT_OF_CTC':
          return `${component.value}% of CTC`;
        case 'PERCENT_OF_BASIC':
          return `${component.value}% of Basic`;
        case 'FORMULA':
          return component.formula ?? 'Formula';
      }
    };

    return [
      column.accessor('name', {
        header: 'Component',
        meta: { label: 'Component' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-44">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold">
              {original.name}
              {original.statutory && (
                <ShieldCheck className="size-3.5 text-info" aria-label="Statutory" />
              )}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{original.code}</p>
          </div>
        ),
      }),
      column.accessor('type', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ getValue }) => (
          <span
            className={cn(
              'inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
              TONE_STYLES[COMPONENT_TYPE_META[getValue()].tone].soft,
            )}
          >
            {COMPONENT_TYPE_META[getValue()].label}
          </span>
        ),
      }),
      column.accessor(ruleOf, {
        id: 'rule',
        header: 'Calculation',
        meta: { label: 'Calculation', cellClassName: 'min-w-44 max-w-72 text-[13px]' },
        cell: ({ getValue }) => <span className="line-clamp-2">{getValue()}</span>,
      }),
      column.accessor('taxable', {
        header: 'Taxable',
        meta: { label: 'Taxable' },
        cell: ({ getValue }) => <YesNo value={getValue()} label="Taxable" />,
      }),
      column.accessor('pfApplicable', {
        header: 'PF wage',
        meta: { label: 'PF wage' },
        cell: ({ getValue }) => <YesNo value={getValue()} label="Counts towards PF wages" />,
      }),
      column.accessor('onPayslip', {
        header: 'On payslip',
        meta: { label: 'On payslip' },
        cell: ({ getValue }) => <YesNo value={getValue()} label="Shown on payslip" />,
      }),
      column.accessor((component) => (component.active ? 'ACTIVE' : 'INACTIVE'), {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge tone={ACTIVE_META[getValue()].tone} label={ACTIVE_META[getValue()].label} />
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.name}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.PAYROLL.CONFIGURE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.PAYROLL.CONFIGURE,
              },
            ]}
          />
        ),
      }),
    ];
  }, [format, onEdit]);

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(component) => component.id}
      empty={
        <EmptyState
          icon={Puzzle}
          title="No components match"
          description="Clear the search or type filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search components" />}
          filters={
            <FilterSelect
              label="Types"
              value={type}
              options={COMPONENT_TYPE_OPTIONS}
              onChange={setType}
            />
          }
        />
      )}
    />
  );
}
