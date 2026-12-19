import { PieChart, type PieSlice } from '@/components/charts/PieChart';
import { cn } from '@/utils/cn';

export function PieBreakdown({
  data,
  centerLabel,
  height = 200,
  className,
  showZeros = false,
  emptyTitle = 'No chart data yet',
  layout = 'row',
  onSliceClick,
}: {
  data: PieSlice[];
  centerLabel?: { value: string; caption: string; valueClassName?: string };
  height?: number;
  className?: string;
  /** Keep 0-value rows in the legend so a status mix still lists every bucket. */
  showZeros?: boolean;
  emptyTitle?: string;
  layout?: 'row' | 'stack';
  onSliceClick?: (slice: PieSlice) => void;
}) {
  const slices = data.filter((slice) => slice.value > 0);
  const legend = showZeros ? data : slices;
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const stacked = layout === 'stack';
  const box = stacked ? 168 : 200;

  if (!slices.length) {
    return (
      <div className={cn('flex min-h-40 items-center justify-center text-sm text-muted-foreground', className)}>
        {emptyTitle}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex gap-4',
        stacked ? 'flex-col' : 'flex-col sm:flex-row sm:items-center',
        className,
      )}
    >
      <div className="mx-auto shrink-0" style={{ width: box, height: box }}>
        <PieChart
          data={slices}
          height={stacked ? 168 : height}
          innerRadius={stacked ? 48 : 58}
          outerRadius={stacked ? 70 : 82}
          legend={false}
          centerLabel={centerLabel}
          onSliceClick={onSliceClick}
        />
      </div>
      <ul className="min-w-0 flex-1 space-y-2.5 text-sm">
        {legend.map((slice) => {
          const row = (
            <>
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: slice.color ?? `var(--color-${slice.key})` }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{slice.label}</span>
              <span className="font-semibold tabular-nums">{slice.value}</span>
              <span className="w-11 text-right text-xs text-muted-foreground tabular-nums">
                {total === 0 ? '0%' : `${((slice.value / total) * 100).toFixed(0)}%`}
              </span>
            </>
          );
          return (
            <li key={slice.key}>
              {onSliceClick ? (
                <button
                  type="button"
                  onClick={() => onSliceClick(slice)}
                  className="flex w-full items-center gap-2.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-muted/60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {row}
                </button>
              ) : (
                <div className="flex items-center gap-2.5">{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
