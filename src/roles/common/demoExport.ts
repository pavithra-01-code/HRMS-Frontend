import { notify } from '@/services/notification/toast.service';
import { exportCsv, type CsvColumn } from '@/utils/export/exportCsv';

/** Download a CSV and confirm in the toast — demo tables use this instead of toast-only Export. */
export function exportTable<TRow>(
  filename: string,
  rows: readonly TRow[],
  columns: readonly CsvColumn<TRow>[],
  message?: string,
): void {
  exportCsv(filename, rows, columns);
  notify.success(message ?? `${rows.length} rows exported`, filename);
}
