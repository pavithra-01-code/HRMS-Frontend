import { flexRender, type Cell, type Column, type Row } from '@tanstack/react-table';

import { cn } from '@/utils/cn';

import { ACTIONS_COLUMN_ID } from './table.constants';
import './table.types';

function columnLabel<TData>(column: Column<TData>) {
  const { meta, header } = column.columnDef;
  return meta?.label ?? (typeof header === 'string' ? header : column.id);
}

const renderCell = <TData,>(cell: Cell<TData, unknown>) =>
  flexRender(cell.column.columnDef.cell, cell.getContext());

interface DataTableGridProps<TData> {
  rows: Row<TData>[];
  onRowClick?: (row: TData) => void;
}

/** The same rows as cards: first column as the title, the rest as labelled details. */
export function DataTableGrid<TData>({ rows, onRowClick }: DataTableGridProps<TData>) {
  return (
    <ul className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
      {rows.map((row) => {
        const cells = row.getVisibleCells();
        const actions = cells.find((cell) => cell.column.id === ACTIONS_COLUMN_ID);
        const [primary, ...details] = cells.filter((cell) => cell !== actions);
        return (
          <li
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            className={cn(
              'flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors',
              onRowClick && 'cursor-pointer hover:border-primary/40',
            )}
          >
            {/* The title gets the full width; actions live in a footer (below) so a row of
                buttons never squeezes the name, and every card in a row keeps the same shape. */}
            <div className="min-w-0 text-[13px]">{primary && renderCell(primary)}</div>
            {details.length > 0 && (
              <dl className="grid gap-2.5 border-t pt-3 text-[13px]">
                {details.map((cell) =>
                  cell.column.columnDef.meta?.gridStacked ? (
                    <div key={cell.id} className="min-w-0 space-y-1.5">
                      <dt className="text-xs text-muted-foreground">{columnLabel(cell.column)}</dt>
                      <dd className="flex min-w-0 *:min-w-0">{renderCell(cell)}</dd>
                    </div>
                  ) : (
                    <div key={cell.id} className="flex min-w-0 items-center justify-between gap-3">
                      <dt className="shrink-0 text-xs text-muted-foreground">
                        {columnLabel(cell.column)}
                      </dt>
                      <dd className="flex min-w-0 justify-end text-right *:min-w-0">
                        {renderCell(cell)}
                      </dd>
                    </div>
                  ),
                )}
              </dl>
            )}
            {actions && (
              // mt-auto pins the footer to the card bottom, so buttons line up across a row of cards.
              // Clicks here are the button's own action, not "open this row".
              <div
                className="mt-auto flex flex-wrap justify-end gap-2 border-t pt-3"
                onClick={(event) => event.stopPropagation()}
              >
                {renderCell(actions)}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
