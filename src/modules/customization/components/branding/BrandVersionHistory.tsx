import { History, RotateCcw } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { BrandingVersion } from '../../types/branding.types';

/** Older versions are only listed in the audit trail. */
const VISIBLE_VERSIONS = 5;

interface BrandVersionHistoryProps {
  history: readonly BrandingVersion[];
  canRestore: boolean;
  onRestore: (version: BrandingVersion) => void;
}

export function BrandVersionHistory({ history, canRestore, onRestore }: BrandVersionHistoryProps) {
  const format = useFormatters();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="size-4 text-muted-foreground" aria-hidden />
          Version history
        </CardTitle>
        <CardDescription>Every publish is kept. Restoring creates a new version.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-0">
          {history.slice(0, VISIBLE_VERSIONS).map((version, index) => (
            <li key={version.id} className="relative flex gap-3 pb-4 last:pb-0">
              {index < Math.min(history.length, VISIBLE_VERSIONS) - 1 && (
                <span className="absolute top-8 bottom-0 left-3.5 w-px bg-border" aria-hidden />
              )}
              <UserAvatar name={version.publishedBy} src={version.publishedByAvatarUrl} size="sm" />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-semibold tabular-nums">v{version.version}</span>
                  {index === 0 && (
                    <StatusBadge tone="success" label="Live" className="h-5 text-[11px]" />
                  )}
                </div>
                <p className="text-[13px]">{version.summary}</p>
                <p className="text-xs text-muted-foreground">
                  {version.publishedBy} · {format.dateTime(version.publishedAt)}
                </p>
              </div>
              {index > 0 && canRestore && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  onClick={() => onRestore(version)}
                  aria-label={`Restore version ${version.version}`}
                >
                  <RotateCcw aria-hidden />
                  Restore
                </Button>
              )}
            </li>
          ))}
        </ol>
        {history.length > VISIBLE_VERSIONS && (
          <p className="mt-3 text-xs text-muted-foreground">
            {history.length - VISIBLE_VERSIONS} older versions are kept in the audit trail.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
