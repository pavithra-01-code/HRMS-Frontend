import { createColumnHelper } from '@tanstack/react-table';
import { Eye, Layers3, Pencil } from 'lucide-react';
import { useMemo } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import { PF_MODE_LABELS } from '../constants/payroll.constants';
import type { SalaryStructure } from '../types/payroll.types';

const column = createColumnHelper<SalaryStructure>();

interface StructuresTableProps {
  structures: SalaryStructure[];
  onEdit: (structure: SalaryStructure) => void;
  onPreview: (structure: SalaryStructure) => void;
}

export function StructuresTable({ structures, onEdit, onPreview }: StructuresTableProps) {
  const format = useFormatters();

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Structure',
        meta: { label: 'Structure' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-40">
            <p className="text-[13px] font-semibold">{original.name}</p>
            <p className="text-xs text-muted-foreground">
              {original.gradeFrom === original.gradeTo
                ? original.gradeFrom
                : `${original.gradeFrom} – ${original.gradeTo}`}
            </p>
          </div>
        ),
      }),
      column.accessor('basicPercentOfCtc', {
        header: 'Basic',
        meta: { label: 'Basic', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => `${getValue()}% of CTC`,
      }),
      column.accessor('hraPercentOfBasic', {
        header: 'HRA',
        meta: { label: 'HRA', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => `${getValue()}% of Basic`,
      }),
      column.accessor('pfMode', {
        header: 'PF',
        meta: { label: 'PF', cellClassName: 'min-w-36 text-[13px]' },
        cell: ({ getValue }) => PF_MODE_LABELS[getValue()],
      }),
      column.accessor('employees', {
        header: 'Employees',
        meta: { label: 'Employees', cellClassName: 'text-[13px] font-semibold tabular-nums' },
        cell: ({ getValue }) => format.number(getValue()),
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
                onSelect: () => onPreview(original),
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
    ],
    [format, onEdit, onPreview],
  );

  return (
    <DataTable
      columns={columns}
      data={structures}
      getRowId={(structure) => structure.id}
      empty={
        <EmptyState
          icon={Layers3}
          title="No salary structures"
          description="Create one per grade band to generate offers and payslips."
        />
      }
    />
  );
}
