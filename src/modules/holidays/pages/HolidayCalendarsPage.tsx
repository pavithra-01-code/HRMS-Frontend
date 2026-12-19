import {
  ArrowUpDown,
  CalendarClock,
  CalendarHeart,
  CalendarPlus,
  History,
  PartyPopper,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { countryName } from '@/components/common/countries';
import { CountryFlag } from '@/components/common/CountryFlag';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';
import { toISODate } from '@/utils/date/parseDate';

import { AddHolidayDialog } from '../components/AddHolidayDialog';
import { HolidayList } from '../components/HolidayList';
import { MonthGrid } from '../components/MonthGrid';
import {
  HOLIDAY_ROUTES,
  HOLIDAY_SORT_OPTIONS,
  HOLIDAY_TYPE_META,
  HOLIDAY_TYPES,
  type HolidaySort,
} from '../constants/holidays.constants';
import { useHolidayCalendars, usePublishCalendar, useRemoveHoliday } from '../hooks/useHolidays';
import type { Holiday } from '../types/holidays.types';
import { holidayStats, inDaysLabel, splitByToday } from '../utils/holidayStats';

const MONTHS_PER_YEAR = 12;

/** HR-16: holiday calendars per location, published to the people who work there. */
export default function HolidayCalendarsPage() {
  const title = useNavItemLabel(HOLIDAY_ROUTES.calendars, 'Holiday Calendars');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [region, setRegion] = useState<string>();
  const [country, setCountry] = useState<string>();
  const [sort, setSort] = useState<HolidaySort>('DATE');
  const calendars = useHolidayCalendars(year);
  const publish = usePublishCalendar();
  const remove = useRemoveHoliday();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Holiday | null>(null);
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const all = calendars.data?.calendars ?? [];
  const countryOptions = [
    ...new Set(all.flatMap((item) => (item.country ? [item.country] : []))),
  ].map((code) => ({ value: code, label: countryName(code) }));
  const shown = country ? all.filter((item) => item.country === country) : all;
  const calendar = shown.find((item) => item.region === region) ?? shown[0] ?? null;
  const today = toISODate(new Date());
  const stats = holidayStats(calendar?.holidays ?? [], new Date(`${today}T00:00:00`));
  const byDate = useMemo(
    () => new Map((calendar?.holidays ?? []).map((holiday) => [holiday.date, holiday])),
    [calendar],
  );
  const lists = useMemo(
    () => splitByToday(calendar?.holidays ?? [], today, sort),
    [calendar, today, sort],
  );
  const canManage = can(PERMISSIONS.HOLIDAY.MANAGE);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        titleAdornment={
          calendar && (
            <StatusBadge
              tone={calendar.published ? 'success' : 'warning'}
              label={calendar.published ? 'Published' : 'Draft'}
            />
          )
        }
        description="Public, optional and company holidays for each location, published to the people who work there."
        actions={
          <>
            <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
              <SelectTrigger className="min-w-28" aria-label="Year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(calendars.data?.years ?? [year]).map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canManage && calendar && (
              <>
                <Button variant="outline" onClick={() => setAdding(true)}>
                  <CalendarPlus aria-hidden />
                  Add holiday
                </Button>
                {!calendar.published && (
                  <Button onClick={() => setConfirmingPublish(true)}>
                    <Send aria-hidden />
                    Publish {calendar.year}
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      {all.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={calendar?.region} onValueChange={setRegion} className="max-w-full min-w-0">
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              {shown.map((item) => (
                <TabsTrigger key={item.id} value={item.region} className="gap-2 px-4 py-1.5">
                  {item.country && <CountryFlag country={item.country} />}
                  {item.name}
                  <span className="text-xs text-muted-foreground">{item.employees}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="w-full sm:w-auto">
            <FilterPanel activeCount={country ? 1 : 0} onReset={() => setCountry(undefined)}>
              <FilterSelect
                label="Countries"
                value={country}
                options={countryOptions}
                onChange={setCountry}
                className="flex-1 sm:flex-none"
              />
              <Select value={sort} onValueChange={(value) => setSort(value as HolidaySort)}>
                <SelectTrigger className="flex-1 sm:flex-none" aria-label="Sort holidays">
                  <ArrowUpDown className="text-muted-foreground" aria-hidden />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOLIDAY_SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterPanel>
          </div>
        </div>
      )}

      <StatGrid>
        <KpiCard
          label="Public holidays"
          value={String(stats.byType.PUBLIC)}
          icon={PartyPopper}
          tone="primary"
          footnote={`${stats.weekdaysOff} fall on a weekday`}
        />
        <KpiCard
          label="Optional holidays"
          value={String(stats.byType.RESTRICTED)}
          icon={Sparkles}
          tone="warning"
          footnote="Taken against the optional holiday quota"
        />
        <KpiCard
          label="Next holiday"
          value={stats.next ? format.pattern(stats.next.holiday.date, 'd MMM') : '—'}
          icon={Sun}
          tone="success"
          footnote={
            stats.next
              ? `${stats.next.holiday.name} · ${inDaysLabel(stats.next.inDays)}`
              : 'No more holidays this year'
          }
        />
        <KpiCard
          label="Still to come"
          value={String(stats.upcoming.length)}
          icon={CalendarHeart}
          tone="violet"
          footnote={`${stats.byType.COMPANY} company days included`}
        />
      </StatGrid>

      <QueryState query={calendars} loading={<LoadingState variant="page" />}>
        {() =>
          calendar && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-base">{calendar.year} at a glance</CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-1.5 text-[13px]">
                      {calendar.country && (
                        <>
                          <CountryFlag country={calendar.country} />
                          {countryName(calendar.country)} ·
                        </>
                      )}
                      <span>
                        {calendar.region} · applies to {calendar.locations.join(', ')}
                      </span>
                    </CardDescription>
                  </div>
                  <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {HOLIDAY_TYPES.map((type) => (
                      <li key={type} className="flex items-center gap-1.5">
                        <span
                          className={cn('size-3 rounded-sm', HOLIDAY_TYPE_META[type].cell)}
                          aria-hidden
                        />
                        {HOLIDAY_TYPE_META[type].label}
                      </li>
                    ))}
                  </ul>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-x-6 gap-y-6 min-[420px]:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4">
                    {Array.from({ length: MONTHS_PER_YEAR }, (_, month) => (
                      <MonthGrid
                        key={month}
                        month={new Date(calendar.year, month, 1)}
                        holidays={byDate}
                        today={today}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
              <div className="relative min-w-0">
                <div className="flex flex-col gap-5 xl:absolute xl:inset-0">
                  <HolidayList
                    className="xl:min-h-0 xl:flex-auto"
                    title="Upcoming holidays"
                    description={`${lists.upcoming.length} still to come in ${calendar.year}`}
                    icon={CalendarClock}
                    holidays={lists.upcoming}
                    country={calendar.country}
                    empty={{
                      title: 'No upcoming holidays',
                      description: 'Every holiday on this calendar has already passed.',
                    }}
                    canManage={canManage}
                    onRemove={setRemoving}
                  />
                  <HolidayList
                    className="xl:min-h-0 xl:flex-auto"
                    title="Past holidays"
                    description={`${lists.past.length} already observed${sort === 'DATE' ? ', most recent first' : ''}`}
                    icon={History}
                    holidays={lists.past}
                    country={calendar.country}
                    empty={{
                      title: 'No past holidays',
                      description: 'Holidays move here once their date has passed.',
                    }}
                    past
                    canManage={canManage}
                    onRemove={setRemoving}
                  />
                </div>
              </div>
            </div>
          )
        }
      </QueryState>

      <AddHolidayDialog calendar={calendar} open={adding} onOpenChange={setAdding} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name ?? 'holiday'}?`}
        description={
          calendar?.published
            ? `${calendar.employees} people on the ${calendar.name} calendar will be told the office is open that day.`
            : 'The calendar is still a draft, so nobody has seen this holiday yet.'
        }
        confirmLabel="Remove holiday"
        destructive
        onConfirm={() =>
          calendar && removing && remove.mutateAsync({ calendar, holiday: removing })
        }
      />
      <ConfirmDialog
        open={confirmingPublish}
        onOpenChange={setConfirmingPublish}
        title={`Publish the ${calendar?.name ?? ''} ${calendar?.year ?? ''} calendar?`}
        description={`${calendar?.holidays.length ?? 0} holidays become visible to ${calendar?.employees ?? 0} employees and are added to attendance and leave calculations.`}
        confirmLabel="Publish calendar"
        onConfirm={() => calendar && publish.mutateAsync(calendar)}
      />
    </PageTransition>
  );
}
