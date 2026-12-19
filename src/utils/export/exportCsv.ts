import { downloadBlob } from './downloadBlob';
import type { ExportColumn, ExportValue } from './export.types';

export type CsvColumn<TRow> = ExportColumn<TRow>;

function escapeCell(value: ExportValue): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<TRow>(rows: readonly TRow[], columns: readonly CsvColumn<TRow>[]): string {
  const header = columns.map((column) => escapeCell(column.header)).join(',');
  const body = rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(','));
  return [header, ...body].join('\r\n');
}

export function exportCsv<TRow>(
  filename: string,
  rows: readonly TRow[],
  columns: readonly CsvColumn<TRow>[],
): void {
  const csv = toCsv(rows, columns);
  downloadBlob(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), filename);
}
