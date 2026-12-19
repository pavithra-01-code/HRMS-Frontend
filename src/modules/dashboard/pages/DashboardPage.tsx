import { endOfMonth, startOfMonth } from 'date-fns';
import { CalendarDays, ChevronDown, LayoutDashboard } from 'lucide-react';
import type { CSSProperties } from 'react';

import { ExtensionRenderer } from '@/components/common/ExtensionSlot';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/hooks/auth/useAuth';
import { useNow } from '@/hooks/common/useNow';
import { useNavigation } from '@/hooks/modules/useNavigation';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

import { ManageCardsPopover } from '../components/ManageCardsPopover';
import { colSpanClass, DASHBOARD_COLUMNS } from '../constants/dashboard.constants';
import { useDashboardLayout, type PlacedWidget } from '../hooks/useDashboardLayout';
import { greetingFor } from '../utils/greeting';

const MINUTE_MS = 60_000;
/** `grid-cols-1` (minmax(0, 1fr)) keeps wide content, like tables, from widening the page. */
const GRID_CLASSES = 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12';
/**
 * With the rail beside the main grid (xl), both columns share the outer grid's rows, so
 * cards side by side are equally tall and the columns end level.
 */
const SHARED_ROWS_CLASS = 'xl:row-span-(--rail-rows) xl:grid-rows-subgrid';
const ROW_SPAN_CLASS = 'xl:row-span-(--row-span)';

/** The row each widget lands on when the main grid packs them at xl+ (in order). */
function mainRowIndexes(widgets: PlacedWidget[]) {
  let row = -1;
  let used = DASHBOARD_COLUMNS;
  return widgets.map(({ colSpan }) => {
    if (used + colSpan > DASHBOARD_COLUMNS) {
      row += 1;
      used = 0;
    }
    used += colSpan;
    return row;
  });
}

/**
 * Rows each widget spans when its column has `extra` rows fewer than the other: the row of
 * the last widget marked `fill` (else the last row) takes them.
 */
function rowSpans(widgets: PlacedWidget[], rowIndexes: number[], extra: number) {
  const marked = widgets.findLastIndex((widget) => widget.fill);
  const fillRow = marked === -1 ? rowIndexes.at(-1) : rowIndexes[marked];
  return rowIndexes.map((row) => (row === fillRow ? extra + 1 : 1));
}

/** Shared rows for the main grid and rail, and how many each widget spans. */
function railLayout(main: PlacedWidget[], aside: PlacedWidget[]) {
  const mainRows = mainRowIndexes(main);
  const asideRows = aside.map((_, row) => row);
  const mainCount = (mainRows.at(-1) ?? -1) + 1;
  const rows = Math.max(mainCount, aside.length);
  return {
    rows,
    mainSpans: rowSpans(main, mainRows, rows - mainCount),
    asideSpans: rowSpans(aside, asideRows, rows - aside.length),
  };
}

interface WidgetGridProps {
  widgets: PlacedWidget[];
  className: string;
  /** Rows each widget spans in a shared-row layout; 1 when omitted. */
  spans?: number[];
  /** Apply each widget's `colSpan`; off for the single-column rail. */
  sized?: boolean;
}

function WidgetGrid({ widgets, className, spans, sized = true }: WidgetGridProps) {
  return (
    <FadeIn stagger className={className}>
      {widgets.map(({ extension, colSpan }, index) => {
        const span = spans?.[index] ?? 1;
        return (
          <FadeInItem
            key={extension.key}
            className={cn(sized && colSpanClass(colSpan), span > 1 && ROW_SPAN_CLASS)}
            style={span > 1 ? ({ '--row-span': span } as CSSProperties) : undefined}
          >
            <ExtensionRenderer extension={extension} props={{}} />
          </FadeInItem>
        );
      })}
    </FadeIn>
  );
}

/**
 * The role home: a greeting, a full-width KPI row, then the role's widgets in a main grid
 * and an optional right rail.
 */
export default function DashboardPage() {
  const { home } = useNavigation();
  usePageTitle(home?.label ?? 'Home');

  const { user } = useAuth();
  const now = useNow(MINUTE_MS);
  const format = useFormatters();
  const placed = useDashboardLayout();
  const hidden = useUiStore((state) => state.hiddenDashboardWidgets);

  const visible = placed.filter(({ extension }) => !hidden.includes(extension.key));
  const top = visible.filter((widget) => widget.area === 'top');
  const main = visible.filter((widget) => widget.area === 'main');
  const aside = visible.filter((widget) => widget.area === 'aside');
  const bottom = visible.filter((widget) => widget.area === 'bottom');
  const withRail = main.length > 0 && aside.length > 0;
  const rail = withRail ? railLayout(main, aside) : undefined;

  const t = useT();
  const firstName = user?.fullName.split(' ')[0];
  const title = firstName ? `${greetingFor(now)}, ${firstName}` : (home?.label ?? 'Home');
  const description = [home?.description ? t(home.description) : null, format.pattern(now, 'EEEE, d MMMM yyyy')]
    .filter(Boolean)
    .join(' ');
  const month = { from: startOfMonth(now), to: endOfMonth(now) };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="h-10 gap-2.5 px-3.5 font-normal">
                  <CalendarDays className="text-muted-foreground" aria-hidden />
                  {format.pattern(month.from, 'MMM d')} – {format.pattern(month.to, 'MMM d, yyyy')}
                  <ChevronDown className="text-muted-foreground" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-0">
                <Calendar mode="range" selected={month} defaultMonth={month.from} />
              </PopoverContent>
            </Popover>
            {placed.length > 0 && <ManageCardsPopover widgets={placed} />}
          </>
        }
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={LayoutDashboard}
          title="Nothing to show yet"
          description={
            placed.length > 0
              ? 'Turn cards back on with "Manage Cards".'
              : 'Widgets appear here as modules are enabled for your role.'
          }
        />
      ) : (
        <>
          {top.length > 0 && <WidgetGrid widgets={top} className={GRID_CLASSES} />}
          {(main.length > 0 || aside.length > 0) && (
            <div
              className={cn(
                'grid grid-cols-1 items-start gap-4',
                withRail && 'xl:grid-cols-[minmax(0,1fr)_336px] xl:items-stretch',
              )}
              style={rail ? ({ '--rail-rows': rail.rows } as CSSProperties) : undefined}
            >
              {main.length > 0 && (
                <WidgetGrid
                  widgets={main}
                  className={cn(GRID_CLASSES, rail && SHARED_ROWS_CLASS)}
                  spans={rail?.mainSpans}
                />
              )}
              {aside.length > 0 && (
                <WidgetGrid
                  widgets={aside}
                  className={cn(
                    'grid grid-cols-1 gap-4',
                    rail && `md:grid-cols-2 xl:grid-cols-1 ${SHARED_ROWS_CLASS}`,
                  )}
                  spans={rail?.asideSpans}
                  sized={false}
                />
              )}
            </div>
          )}
          {bottom.length > 0 && <WidgetGrid widgets={bottom} className={GRID_CLASSES} />}
        </>
      )}
    </div>
  );
}
