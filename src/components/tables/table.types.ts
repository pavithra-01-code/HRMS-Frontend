import type { RowData } from '@tanstack/react-table';

declare module '@tanstack/react-table' {
  // Type parameters must match the library's declaration to merge.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Human-readable column name for the visibility menu and exports. */
    label?: string;
    headerClassName?: string;
    cellClassName?: string;
    /** In grid cards, put the value under its label instead of beside it (for wide content). */
    gridStacked?: boolean;
  }
}
