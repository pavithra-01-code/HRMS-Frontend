import type { UseQueryResult } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Columns3, TableProperties } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { DataTable } from '@/components/tables/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { BuilderResult, ReportColumn, ReportRow } from '../../types/reports.types';

const column = createColumnHelper<ReportRow>();

function ResultTable({ result, refreshing }: { result: BuilderResult; refreshing: boolean }) {
  const format = useFormatters();
  const columns = useMemo(
    () =>
      result.columns.map((item: ReportColumn) =>
        column.accessor((row) => row[item.key], {
          id: item.key,
          header: item.label,
          meta: {
            label: item.label,
            cellClassName: cn(
              'text-[13px] whitespace-nowrap',
              item.type === 'NUMBER' && 'text-right tabular-nums',
            ),
            headerClassName: item.type === 'NUMBER' ? 'text-right' : undefined,
          },
          cell: ({ getValue }) => {
            const value = getValue();
            if (value === undefined || value === '')
              return <span className="text-muted-foreground">—</span>;
            if (item.type === 'NUMBER' && typeof value === 'number') return format.number(value);
            if (item.type === 'DATE') return format.date(String(value));
            return String(value);
          },
        }),
      ),
    [format, result.columns],
  );

  return (
    <DataTable
      columns={columns}
      data={result.rows}
      isFetching={refreshing}
      empty={
        <EmptyState
          icon={TableProperties}
          title="No rows match"
          description="Loosen or remove a filter."
        />
      }
    />
  );
}

interface PreviewTableProps {
  query: Pick<
    UseQueryResult<BuilderResult>,
    'data' | 'error' | 'isPending' | 'isError' | 'refetch' | 'isPlaceholderData' | 'isFetching'
  >;
  hasColumns: boolean;
  header: ReactNode;
}

export function PreviewTable({ query, hasColumns, header }: PreviewTableProps) {
  return (
    <section className="space-y-3">
      {header}
      {!hasColumns ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={Columns3}
              title="Pick some columns"
              description="The preview appears as soon as the report has at least one column."
            />
          </CardContent>
        </Card>
      ) : (
        <QueryState query={query} loading={<LoadingState rows={6} />}>
          {(result) => <ResultTable result={result} refreshing={query.isFetching} />}
        </QueryState>
      )}
    </section>
  );
}
