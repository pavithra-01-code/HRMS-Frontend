import { isToday } from 'date-fns';
import { CalendarOff, Clock4, UserCheck, UserX } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { ExportButton } from '@/components/common/ExportButton';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { toISODate } from '@/utils/date/parseDate';
import { exportCsv } from '@/utils/export/exportCsv';

import { AttendanceTable } from '../components/AttendanceTable';
import { DateNavigator } from '../components/DateNavigator';
import { DepartmentAttendanceCard } from '../components/DepartmentAttendanceCard';
import { MarkAttendanceDialog, type MarkRequest } from '../components/MarkAttendanceDialog';
import {
  ATTENDANCE_ROUTES,
  ATTENDANCE_STATUS_META,
  type MarkableStatus,
} from '../constants/attendance.constants';
import { useAttendanceConsole } from '../hooks/useAttendance';
import type { AttendanceRecord } from '../types/attendance.types';
import {
  attendanceByDepartment,
  attendedCount,
  countByStatus,
  durationLabel,
  expectedCount,
} from '../utils/attendanceSummary';

const TREND_SERIES = [
  { key: 'present', label: 'On time', color: 'var(--success)' },
  { key: 'late', label: 'Late', color: 'var(--warning)' },
  { key: 'absent', label: 'Absent', color: 'var(--destructive)' },
];

/** HR-13: the whole organisation's attendance for a day, with corrections. */
export default function AttendanceConsolePage() {
  const title = useNavItemLabel(ATTENDANCE_ROUTES.console, 'Attendance Console');
  usePageTitle(title);

  const format = useFormatters();
  const [date, setDate] = useState(() => toISODate(new Date()));
  const attendance = useAttendanceConsole(date);
  const departments = useDepartmentOptions();
  const [marking, setMarking] = useState<MarkRequest | null>(null);

  const records = useMemo(() => attendance.data?.records ?? [], [attendance.data]);
  const counts = countByStatus(records);
  const expected = expectedCount(counts);
  const attended = attendedCount(counts);
  const flagged = records.filter((record) => record.flags.length > 0).length;
  const trend = (attendance.data?.trend ?? []).map((day) => ({
    day: format.pattern(day.date, 'd MMM'),
    present: day.present,
    late: day.late,
    absent: day.absent,
  }));
  const viewingToday = isToday(new Date(`${date}T00:00:00`));

  const onMark = useCallback(
    (record: AttendanceRecord, status: MarkableStatus) => setMarking({ record, status }),
    [],
  );

  const exportDay = () =>
    exportCsv(`attendance-${date}.csv`, records, [
      { header: 'Employee code', value: (r) => r.employee.code },
      { header: 'Name', value: (r) => r.employee.fullName },
      { header: 'Department', value: (r) => r.departmentName },
      {
        header: 'Shift',
        value: (r) => (r.shift ? `${r.shift.name} ${r.shift.start}-${r.shift.end}` : 'Off'),
      },
      { header: 'Check-in', value: (r) => (r.checkIn ? format.time(r.checkIn) : '') },
      { header: 'Check-out', value: (r) => (r.checkOut ? format.time(r.checkOut) : '') },
      { header: 'Worked', value: (r) => durationLabel(r.workedMinutes) },
      { header: 'Status', value: (r) => ATTENDANCE_STATUS_META[r.status].label },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Live check-ins across every location, late arrivals, absences and corrections."
        actions={
          <>
            <DateNavigator value={date} onChange={setDate} />
            <ExportButton onExport={exportDay} />
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Present"
          value={String(attended)}
          suffix={`/ ${expected}`}
          icon={UserCheck}
          tone="success"
          footnote={
            expected ? `${Math.round((attended / expected) * 100)}% of the expected workforce` : ''
          }
        />
        <KpiCard
          label="Late arrivals"
          value={String(counts.LATE)}
          icon={Clock4}
          tone="warning"
          footnote={`${flagged} records need a look`}
        />
        <KpiCard
          label="Absent"
          value={String(counts.ABSENT)}
          icon={UserX}
          tone="danger"
          footnote={viewingToday ? 'No check-in yet' : 'No check-in all day'}
        />
        <KpiCard
          label="On leave"
          value={String(counts.ON_LEAVE)}
          icon={CalendarOff}
          tone="violet"
          footnote={`${counts.WEEKLY_OFF} on a weekly off`}
        />
      </StatGrid>

      <QueryState query={attendance} loading={<LoadingState variant="page" />}>
        {() => (
          <>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <ChartCard
                title="Last 14 days"
                description="People on time, late and absent each working day"
              >
                <AreaChart data={trend} xKey="day" series={TREND_SERIES} stacked height={250} />
              </ChartCard>
              <DepartmentAttendanceCard rows={attendanceByDepartment(records)} />
            </div>
            <AttendanceTable
              records={records}
              departments={departments.data ?? []}
              onMark={onMark}
            />
          </>
        )}
      </QueryState>

      <MarkAttendanceDialog
        request={marking}
        date={date}
        onOpenChange={(open) => !open && setMarking(null)}
      />
    </PageTransition>
  );
}
