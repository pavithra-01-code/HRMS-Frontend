import { CalendarDays, CheckCircle2, Palmtree, Users } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { APP_CONFIG } from '@/config/app.config';
import { AttendanceTable } from '@/modules/attendance/components/AttendanceTable';
import { DateNavigator } from '@/modules/attendance/components/DateNavigator';
import {
  MarkAttendanceDialog,
  type MarkRequest,
} from '@/modules/attendance/components/MarkAttendanceDialog';
import type { MarkableStatus } from '@/modules/attendance/constants/attendance.constants';
import { useAttendanceConsole } from '@/modules/attendance/hooks/useAttendance';
import type { AttendanceRecord } from '@/modules/attendance/types/attendance.types';
import { useDepartmentOptions } from '@/modules/employee';
import { attendanceRows, leaveRows } from '@/roles/common/workspaceDashboard';
import { dashboardApi } from '@/services/hrms/dashboard';
import { timeKeys, timeMastersApi } from '@/services/hrms/timeMasters';
import { toISODate } from '@/utils/date/parseDate';

import { type Holiday, HolidaysTable } from '../components/HolidaysTable';
import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const LEAVE_SERIES = [
  { key: 'approved', label: 'Approved', color: 'var(--success)' },
  { key: 'pending', label: 'Pending', color: 'var(--warning)' },
  { key: 'rejected', label: 'Rejected', color: 'var(--destructive)' },
];

/** Group time and leave, with the same attendance table HR uses. */
export default function TimeAndLeave() {
  const [date, setDate] = useState(() => toISODate(new Date()));
  const attendance = useAttendanceConsole(date);
  const departments = useDepartmentOptions();
  const [marking, setMarking] = useState<MarkRequest | null>(null);
  const onMark = useCallback(
    (record: AttendanceRecord, status: MarkableStatus) => setMarking({ record, status }),
    [],
  );
  const records = attendance.data?.records ?? [];
  const presentToday = records.filter((record) => record.status === 'PRESENT').length;
  const onLeaveToday = records.filter((record) => record.status === 'ON_LEAVE').length;

  const staleTime = APP_CONFIG.query.staleTime.dashboard;
  const weekQuery = useQuery({
    queryKey: ['dashboard', 'attendance', 'time-leave'],
    queryFn: () => dashboardApi.attendance(),
    staleTime,
  });
  const leaveQuery = useQuery({
    queryKey: ['dashboard', 'leave', 'time-leave'],
    queryFn: () => dashboardApi.leave(),
    staleTime,
  });
  const holidaysQuery = useQuery({
    queryKey: timeKeys.holidays({ upcoming: '1' }),
    queryFn: () => timeMastersApi.holidays({ isActive: 'true' }),
  });

  const week = attendanceRows(weekQuery.data?.points ?? []);
  const leaveTrend = leaveRows(leaveQuery.data?.points ?? []);
  const pendingLeave = leaveTrend.at(-1)?.pending ?? 0;
  const holidays = useMemo<Holiday[]>(
    () =>
      (holidaysQuery.data?.items ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        date: row.holidayDate.slice(0, 10),
        where: row.shiftName || 'All locations',
        type: row.isOptional ? 'Optional' : 'Public',
      })),
    [holidaysQuery.data?.items],
  );

  return (
    <SuperAdminScreen
      title="Time & Leave"
      description="Attendance, leave and holidays for the organisation."
      actions={<DateNavigator value={date} onChange={setDate} />}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Present today"
          value={attendance.isLoading ? '—' : String(presentToday)}
          footnote={presentToday ? "From today's attendance board" : 'No punches on this date'}
          icon={CheckCircle2}
          tone="success"
        />
        <SuperAdminStat
          label="On leave"
          value={attendance.isLoading ? '—' : String(onLeaveToday)}
          icon={Palmtree}
          tone="warning"
        />
        <SuperAdminStat
          label="Pending leave"
          value={String(pendingLeave || '—')}
          footnote={pendingLeave ? 'Latest leave cycle' : 'None waiting'}
          icon={CalendarDays}
        />
        <SuperAdminStat
          label="Headcount"
          value={attendance.isLoading ? '—' : String(records.length)}
          footnote="On today's board"
          icon={Users}
          tone="violet"
        />
      </div>
      <Tabs defaultValue="attendance">
        <TabsList>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="leave">Leave</TabsTrigger>
        </TabsList>
        <TabsContent value="attendance" className="mt-4">
          <SectionCard title="This week" description="Present, leave and absent">
            {week.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No attendance trend yet.
              </p>
            ) : (
              <BarChart
                data={week}
                xKey="day"
                height={220}
                stacked
                series={[
                  { key: 'present', label: 'Present', color: 'var(--success)' },
                  { key: 'leave', label: 'On leave', color: 'var(--warning)' },
                  { key: 'absent', label: 'Absent', color: 'var(--destructive)' },
                ]}
              />
            )}
          </SectionCard>
        </TabsContent>
        <TabsContent value="leave" className="mt-4">
          <SectionCard
            title="Leave requests"
            description="Requests across the group, by decision"
          >
            {leaveTrend.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No leave trend yet.
              </p>
            ) : (
              <AreaChart data={leaveTrend} xKey="month" series={LEAVE_SERIES} stacked height={250} />
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      <section className="space-y-3" aria-labelledby="attendance-heading">
        <h2 id="attendance-heading" className="text-base font-semibold tracking-normal">
          Attendance
        </h2>
        <QueryState query={attendance} loading={<LoadingState rows={6} />}>
          {(data) => (
            <AttendanceTable
              records={data.records}
              departments={departments.data ?? []}
              onMark={onMark}
            />
          )}
        </QueryState>
      </section>

      <section className="space-y-3" aria-labelledby="holidays-heading">
        <h2 id="holidays-heading" className="text-base font-semibold tracking-normal">
          Holidays
        </h2>
        <HolidaysTable holidays={holidays} />
      </section>

      <MarkAttendanceDialog
        request={marking}
        date={date}
        onOpenChange={(open) => !open && setMarking(null)}
      />
    </SuperAdminScreen>
  );
}
