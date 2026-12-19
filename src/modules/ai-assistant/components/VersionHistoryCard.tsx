import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import type { AiPolicyVersion } from '../types/aiPolicies.types';

const SHOWN_VERSIONS = 5;

export function VersionHistoryCard({ history }: { history: AiPolicyVersion[] }) {
  const format = useFormatters();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Policy versions</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-4 border-l pl-5">
          {history.slice(0, SHOWN_VERSIONS).map((entry, index) => (
            <li key={entry.version} className="relative">
              <span
                aria-hidden
                className={cn(
                  'absolute top-1 -left-[1.6rem] size-2.5 rounded-full ring-4 ring-card',
                  index === 0 ? 'bg-primary' : 'bg-muted-foreground/40',
                )}
              />
              <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                <span className="font-semibold tabular-nums">v{entry.version}</span>
                <span className="text-xs text-muted-foreground">
                  {entry.updatedBy} · {format.date(entry.updatedAt)}
                </span>
                {index === 0 && <StatusBadge tone="success" label="Live" />}
              </p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{entry.summary}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
