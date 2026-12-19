import { ChevronLeft, ChevronRight, Sparkles, WandSparkles } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { TeamLeadScreen } from '../components/TeamLeadScreen';

const SHIFTS = ['General', 'Early', 'Late', 'Off', 'Leave'] as const;
type Shift = (typeof SHIFTS)[number];

const DAYS = ['Mon 5', 'Tue 6', 'Wed 7', 'Thu 8', 'Fri 9', 'Sat 10', 'Sun 11'] as const;

const SHIFT_CLASS: Record<Shift, string> = {
  General: 'bg-primary/12 text-primary',
  Early: 'bg-info/12 text-info',
  Late: 'bg-warning/15 text-warning',
  Off: 'bg-muted text-muted-foreground',
  Leave: 'bg-success/12 text-success',
};

const WEEK_ONE: Record<string, Shift[]> = {};

const WEEK_TWO: Record<string, Shift[]> = {};

const WEEKS = [
  { label: 'Week of Oct 5 – Oct 11, 2026', grid: WEEK_ONE },
  { label: 'Week of Oct 12 – Oct 18, 2026', grid: WEEK_TWO },
];

const NAMES = Object.keys(WEEK_ONE);

function nextShift(current: Shift): Shift {
  const index = SHIFTS.indexOf(current);
  return SHIFTS[(index + 1) % SHIFTS.length] ?? 'General';
}

function isShift(value: string): value is Shift {
  return (SHIFTS as readonly string[]).includes(value);
}

/** TL-4 · Shift Roster. */
export default function ShiftRoster() {
  const [week, setWeek] = useState(0);
  const [grids, setGrids] = useState([WEEK_ONE, WEEK_TWO]);
  const [publishOpen, setPublishOpen] = useState(false);

  const current = grids[week] ?? WEEK_ONE;
  const label = WEEKS[week]?.label ?? 'Week of Oct 5 – Oct 11, 2026';

  function setCell(name: string, day: number, shift: Shift) {
    setGrids((currentGrids) =>
      currentGrids.map((grid, index) => {
        if (index !== week) return grid;
        const row = grid[name];
        if (!row) return grid;
        const next = row.map((value, cell) => (cell === day ? shift : value));
        return { ...grid, [name]: next };
      }),
    );
  }

  return (
    <TeamLeadScreen
      title="Shift roster"
      description="Drag a shift onto a day to assign it. Leave and holidays are blocked automatically."
      actions={
        <>
          <Button
            variant="outline"
            onClick={() => {
              setGrids((currentGrids) =>
                currentGrids.map((grid, index) => (index === 1 ? WEEK_TWO : grid)),
              );
              setWeek(1);
              notify.success('Next week filled from this week’s pattern');
            }}
          >
            <WandSparkles aria-hidden /> Auto-fill next week
          </Button>
          <Button onClick={() => setPublishOpen(true)}>Publish roster</Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous week"
            disabled={week === 0}
            onClick={() => setWeek((value) => Math.max(0, value - 1))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <p className="text-sm font-medium">{label}</p>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next week"
            disabled={week >= WEEKS.length - 1}
            onClick={() => setWeek((value) => Math.min(WEEKS.length - 1, value + 1))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['General', 'General 10–19'],
              ['Early', 'Early 07–16'],
              ['Late', 'Late 13–22'],
              ['Off', 'Week off'],
              ['Leave', 'Leave'],
            ] as const
          ).map(([shift, legend]) => (
            <span
              key={shift}
              draggable
              onDragStart={(event) => event.dataTransfer.setData('text/plain', shift)}
              className={cn(
                'cursor-grab rounded-full px-2.5 py-1 text-xs font-medium',
                SHIFT_CLASS[shift],
              )}
            >
              {legend}
            </span>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-left text-[11px] tracking-wide text-muted-foreground uppercase">
                <th className="px-2 font-medium">Member</th>
                {DAYS.map((day) => (
                  <th key={day} className="px-1 text-center font-medium">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NAMES.map((name) => {
                const row = current[name];
                return (
                  <tr key={name}>
                    <td className="px-2 font-medium">{name}</td>
                    {DAYS.map((day, index) => {
                      const shift = row?.[index] ?? 'Off';
                      return (
                        <td key={day} className="px-1">
                          <button
                            type="button"
                            draggable
                            onDragStart={(event) => event.dataTransfer.setData('text/plain', shift)}
                            onDragOver={(event) => event.preventDefault()}
                            onDrop={(event) => {
                              event.preventDefault();
                              const next = event.dataTransfer.getData('text/plain');
                              if (isShift(next)) setCell(name, index, next);
                            }}
                            onClick={() => setCell(name, index, nextShift(shift))}
                            className={cn(
                              'w-full rounded-lg px-2 py-1.5 text-xs font-medium',
                              SHIFT_CLASS[shift],
                            )}
                          >
                            {shift}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              <tr className="text-xs text-muted-foreground">
                <td className="px-2 pt-2">Coverage (min 6)</td>
                {DAYS.map((day, index) => {
                  const working = NAMES.filter((name) => {
                    const shift = current[name]?.[index];
                    return shift !== 'Off' && shift !== 'Leave';
                  }).length;
                  return (
                    <td key={day} className="px-1 pt-2 text-center">
                      {working} / {NAMES.length}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium text-warning">Conflict</p>
            <p className="font-medium">No roster conflicts from live shifts yet</p>
            <p className="text-muted-foreground">Swap appears when the roster has coverage gaps.</p>
            <Button
              variant="outline"
              size="sm"
              disabled
              onClick={() => {
                notify.info('Load a live roster before swapping shifts');
              }}
            >
              Swap Saturday
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium text-warning">Conflict</p>
            <p className="font-medium">Thursday coverage is at the minimum</p>
            <p className="text-muted-foreground">No coverage conflicts from the roster yet.</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 text-sm">
            <p className="inline-flex items-center gap-1 font-medium text-primary">
              <Sparkles className="size-3.5" aria-hidden /> Suggestion
            </p>
            <p className="font-medium">AI suggestion ready</p>
            <p className="text-muted-foreground">
              Balanced next week: equal late shifts, 0 policy breaks
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish roster</DialogTitle>
            <DialogDescription>
              Squad members will get a notification and the roster locks for this week.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setPublishOpen(false);
                notify.success('Roster published to the squad');
              }}
            >
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TeamLeadScreen>
  );
}
