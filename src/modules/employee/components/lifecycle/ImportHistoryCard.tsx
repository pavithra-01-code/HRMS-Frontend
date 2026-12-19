import { FileSpreadsheet } from 'lucide-react';

import { QueryState } from '@/components/feedback/QueryState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatTimeAgo } from '@/utils/date/formatDate';

import { useImportHistory } from '../../hooks/useLifecycle';

export function ImportHistoryCard() {
  const history = useImportHistory();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent imports</CardTitle>
        <CardDescription>Files imported by your HR team.</CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={history} isEmpty={(records) => records.length === 0}>
          {(records) => (
            <ul className="divide-y">
              {records.map((record) => (
                <li key={record.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                    <FileSpreadsheet className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{record.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {record.importedBy} · {formatTimeAgo(record.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <p className="font-semibold text-foreground">{record.imported} added</p>
                    {record.skipped > 0 && (
                      <p className="text-muted-foreground">{record.skipped} skipped</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
