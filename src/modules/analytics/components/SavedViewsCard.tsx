import { Bookmark, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { CHART_TYPE_LABELS, DIMENSION_LABELS, METRIC_META } from '../constants/analytics.constants';
import type { SavedView } from '../types/analytics.types';

interface SavedViewsCardProps {
  views: readonly SavedView[];
  activeId?: string;
  onOpen: (view: SavedView) => void;
  onDelete: (view: SavedView) => void;
}

export function SavedViewsCard({ views, activeId, onOpen, onDelete }: SavedViewsCardProps) {
  const format = useFormatters();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Saved views</CardTitle>
        <CardDescription className="text-[13px]">
          Open one to load it into the explorer
        </CardDescription>
      </CardHeader>
      <CardContent>
        {views.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved views"
            description="Set up the explorer and choose Save view."
          />
        ) : (
          <ul className="-mx-2 space-y-1">
            {views.map((view) => (
              <li
                key={view.id}
                className={cn(
                  'flex items-start gap-1 rounded-lg',
                  view.id === activeId && 'bg-primary/8',
                )}
              >
                <button
                  type="button"
                  onClick={() => onOpen(view)}
                  className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <p className="truncate text-[13px] font-semibold">{view.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {METRIC_META[view.metric].label} by{' '}
                    {DIMENSION_LABELS[view.dimension].toLowerCase()} · {view.months} months ·{' '}
                    {CHART_TYPE_LABELS[view.chartType]}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {view.createdBy} · {format.date(view.createdAt)}
                  </p>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="mt-1.5 shrink-0 text-muted-foreground"
                  aria-label={`Delete ${view.name}`}
                  onClick={() => onDelete(view)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
