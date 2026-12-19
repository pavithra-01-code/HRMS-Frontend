import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { useEssLeaveSummary } from '@/modules/ess/hooks/useEssLeave';
import { formatDayLabel } from '@/modules/ess/utils/dates';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

/**
 * Employee holiday list is derived from leave summary upcoming items (kind = Holiday).
 * There is no dedicated `/api/v1/me/holidays` endpoint in the current backend.
 */
function HolidayListScreen() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const summary = useEssLeaveSummary(year);
  const holidays = (summary.data?.upcoming ?? []).filter((item) =>
    /holiday/i.test(item.kind),
  );
  const optional = lookupsOptional(summary.data?.upcoming);
  const monthHolidays = holidays.filter((item) => {
    const start = new Date(item.startDate);
    return start.getFullYear() === year && start.getMonth() === month;
  });
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: startPad + daysInMonth }, (_, index) => {
    if (index < startPad) return null;
    const day = index - startPad + 1;
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const hit = holidays.find((item) => item.startDate.slice(0, 10) === iso);
    return { day, iso, hit };
  });

  return (
    <MemberScreen
      title="Holiday List"
      description="Holidays from /api/v1/me/leave summary for the selected year (no dedicated /me/holidays API)."
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              if (month === 0) {
                setMonth(11);
                setYear((y) => y - 1);
              } else setMonth((m) => m - 1);
            }}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium">
            {first.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              if (month === 11) {
                setMonth(0);
                setYear((y) => y + 1);
              } else setMonth((m) => m + 1);
            }}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      }
    >
      {summary.isLoading ? <LoadingState variant="rows" /> : null}
      {summary.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(summary.error)}
        </p>
      ) : null}

      <SectionCard
        title={first.toLocaleString('en-IN', { month: 'long' })}
        description={`${monthHolidays.length} holiday(s) this month · ${holidays.length} in ${year}`}
      >
        <div className="mb-4 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
            <div key={label}>{label}</div>
          ))}
          {cells.map((cell, index) => (
            <div
              key={index}
              className={`min-h-12 rounded-md border p-1 text-sm ${
                cell?.hit ? 'border-primary bg-primary/10 font-medium' : 'border-transparent'
              }`}
            >
              {cell ? (
                <>
                  <div>{cell.day}</div>
                  {cell.hit ? (
                    <div className="truncate text-[10px] text-primary">{cell.hit.title}</div>
                  ) : null}
                </>
              ) : null}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={`${year} holidays`} description={`${holidays.length} item(s)`}>
        {holidays.length === 0 && !summary.isLoading ? (
          <EmptyState
            title="No holidays listed"
            description="Holidays appear here once HR publishes the calendar for your location."
          />
        ) : (
          <ul className="divide-y rounded-lg border">
            {holidays.map((item) => (
              <li
                key={`${item.startDate}-${item.title}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDayLabel(item.startDate)}
                    {item.endDate ? ` – ${formatDayLabel(item.endDate)}` : ''}
                  </p>
                </div>
                <StatusBadge
                  label={item.isOptional ? 'Optional' : 'Holiday'}
                  tone={item.isOptional ? 'warning' : 'success'}
                />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {optional.length > 0 ? (
        <SectionCard title="Optional holidays">
          <ul className="space-y-1 text-sm text-muted-foreground">
            {optional.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </SectionCard>
      ) : null}
    </MemberScreen>
  );
}

function lookupsOptional(
  upcoming?: { title: string; isOptional: boolean; kind: string }[],
): string[] {
  return (upcoming ?? [])
    .filter((item) => item.isOptional && /holiday/i.test(item.kind))
    .map((item) => item.title);
}

export default memberOnly(HolidayListScreen, 'E-7', 'Holiday List');
