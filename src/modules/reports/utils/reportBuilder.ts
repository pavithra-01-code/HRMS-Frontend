import {
  FILTER_OPERATOR_META,
  FILTER_OPERATORS,
  GROUP_COUNT_KEY,
  type FieldType,
  type FilterOperator,
} from '../constants/reports.constants';
import type {
  BuilderConfig,
  ReportColumn,
  ReportField,
  ReportFilter,
  ReportRow,
  ReportSort,
} from '../types/reports.types';

export const operatorsFor = (type: FieldType): FilterOperator[] =>
  FILTER_OPERATORS.filter((operator) => FILTER_OPERATOR_META[operator].types.includes(type));

/** A filter only applies once it names a known field, a fitting operator and a value. */
export function isCompleteFilter(filter: ReportFilter, fields: readonly ReportField[]): boolean {
  const field = fields.find((item) => item.key === filter.field);
  const value = filter.value.trim();
  if (!field || !value || !operatorsFor(field.type).includes(filter.operator)) return false;
  return field.type !== 'NUMBER' || Number.isFinite(Number(value));
}

export function matchesFilter(row: ReportRow, filter: ReportFilter): boolean {
  const cell = row[filter.field];
  const value = filter.value.trim();
  if (cell === undefined || cell === '') return filter.operator === 'IS_NOT';
  const text = String(cell).toLowerCase();
  const needle = value.toLowerCase();
  switch (filter.operator) {
    case 'IS':
      return text === needle;
    case 'IS_NOT':
      return text !== needle;
    case 'CONTAINS':
      return text.includes(needle);
    case 'EQUALS':
      return Number(cell) === Number(value);
    case 'GT':
      return Number(cell) > Number(value);
    case 'LT':
      return Number(cell) < Number(value);
    case 'ON':
      return String(cell) === value;
    case 'BEFORE':
      return String(cell) < value;
    case 'AFTER':
      return String(cell) > value;
  }
}

/** Rows that pass every complete filter; incomplete filters are ignored. */
export function applyFilters(
  rows: readonly ReportRow[],
  filters: readonly ReportFilter[],
  fields: readonly ReportField[],
): ReportRow[] {
  const active = filters.filter((filter) => isCompleteFilter(filter, fields));
  return rows.filter((row) => active.every((filter) => matchesFilter(row, filter)));
}

/** A copy with the item at `index` moved one place up (-1) or down (1). */
export function moveItem<T>(items: readonly T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  const next = [...items];
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return next;
  const [item] = next.splice(index, 1) as [T];
  next.splice(target, 0, item);
  return next;
}

/** Ticking adds the column at the end; unticking removes it and keeps the others in order. */
export function toggleColumn(columns: readonly string[], key: string, checked: boolean): string[] {
  if (checked) return columns.includes(key) ? [...columns] : [...columns, key];
  return columns.filter((column) => column !== key);
}

export function compareCells(a: string | number | undefined, b: string | number | undefined) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true });
}

export function sortRows(rows: readonly ReportRow[], sort?: ReportSort): ReportRow[] {
  if (!sort) return [...rows];
  const direction = sort.direction === 'ASC' ? 1 : -1;
  return [...rows].sort((a, b) => compareCells(a[sort.field], b[sort.field]) * direction);
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** One row per value of `groupBy`, with a record count and NUMBER columns summarised. */
export function groupRows(
  rows: readonly ReportRow[],
  groupBy: ReportField,
  selected: readonly ReportField[],
): { columns: ReportColumn[]; rows: ReportRow[] } {
  const measures = selected.filter((field) => field.type === 'NUMBER' && field.key !== groupBy.key);
  const groups = new Map<string, ReportRow[]>();
  for (const row of rows) {
    const key = String(row[groupBy.key] ?? '');
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return {
    columns: [
      { key: groupBy.key, label: groupBy.label, type: groupBy.type },
      { key: GROUP_COUNT_KEY, label: 'Records', type: 'NUMBER' },
      ...measures.map((field) => ({
        key: field.key,
        label: `${field.aggregate === 'AVG' ? 'Avg' : 'Total'} ${field.label.toLowerCase()}`,
        type: field.type,
      })),
    ],
    rows: [...groups.entries()].map(([value, members]) => ({
      [groupBy.key]: value,
      [GROUP_COUNT_KEY]: members.length,
      ...Object.fromEntries(
        measures.map((field) => {
          const total = members.reduce((sum, row) => sum + (Number(row[field.key]) || 0), 0);
          return [field.key, round1(field.aggregate === 'AVG' ? total / members.length : total)];
        }),
      ),
    })),
  };
}

/** Filters, groups, sorts and projects the rows exactly as the saved report will. */
export function buildReport(
  rows: readonly ReportRow[],
  config: BuilderConfig,
  fields: readonly ReportField[],
): { columns: ReportColumn[]; rows: ReportRow[] } {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const selected = config.columns.flatMap((key) => byKey.get(key) ?? []);
  const filtered = applyFilters(rows, config.filters, fields);
  const groupBy = config.groupBy ? byKey.get(config.groupBy) : undefined;

  const shaped = groupBy
    ? groupRows(filtered, groupBy, selected)
    : {
        columns: selected.map(({ key, label, type }) => ({ key, label, type })),
        rows: filtered.map((row) =>
          Object.fromEntries(selected.map((field) => [field.key, row[field.key] ?? ''])),
        ),
      };
  const sort =
    config.sort && shaped.columns.some((column) => column.key === config.sort?.field)
      ? config.sort
      : undefined;
  return { columns: shaped.columns, rows: sortRows(shaped.rows, sort) };
}

/** A safe file name from a report name, e.g. "Sales – Q3 joiners" → "sales-q3-joiners". */
export function reportFileName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'report';
}

/** The columns a report can be sorted by: its output columns. */
export const sortableColumns = (config: BuilderConfig, fields: readonly ReportField[]) =>
  buildReport([], config, fields).columns;
