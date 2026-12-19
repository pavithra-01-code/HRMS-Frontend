import { useMemo, useState } from 'react';

import { useEssAttendanceRequests, useEssDailyBoard } from '@/modules/ess/hooks/useEssAttendance';
import { useEssLeaveRequests, useEssLeaveSummary } from '@/modules/ess/hooks/useEssLeave';
import { useEssPayslips } from '@/modules/ess/hooks/useEssPayslips';
import { useEssProfile } from '@/modules/ess/hooks/useEssProfile';
import { useEssPolicy } from '@/modules/ess/hooks/useEssExit';

import {
  buildEvents,
  buildTasks,
  latestAnnouncement,
  latestPayslip,
  leaveBalanceTotal,
  monthAttendance,
  nextHoliday,
  profileHeadline,
  todayFromBoard,
  upcomingApprovedLeave,
  weekHours,
} from './memberDashboard.utils';

export function useMemberDashboard() {
  const [now] = useState(() => new Date());
  const year = now.getFullYear();
  // Also load next year so Released Jan+ payroll ahead of calendar appears on the home card.
  const payslipYear = now.getMonth() >= 11 ? year + 1 : year;
  const profile = useEssProfile();
  const board = useEssDailyBoard(now);
  const leaveSummary = useEssLeaveSummary(year);
  const leaveRequests = useEssLeaveRequests(year);
  const attendanceRequests = useEssAttendanceRequests();
  const payslips = useEssPayslips(payslipYear);
  const payslipsCurrentYear = useEssPayslips(year);
  const policy = useEssPolicy();

  const headline = profileHeadline(profile.data);
  const today = todayFromBoard(board.data);
  const days = board.data?.days ?? [];
  const leaveTypes = leaveSummary.data?.leaveTypes ?? [];
  const upcoming = leaveSummary.data?.upcoming ?? [];
  const announcement = latestAnnouncement(policy.data?.policies ?? []);
  const holiday = nextHoliday(upcoming);
  const approvedLeave = upcomingApprovedLeave(leaveRequests.data ?? []);
  const mergedPayslips = useMemo(() => {
    const byId = new Map<string, NonNullable<typeof payslips.data>[number]>();
    for (const row of [...(payslipsCurrentYear.data ?? []), ...(payslips.data ?? [])]) {
      byId.set(row.id, row);
    }
    return [...byId.values()];
  }, [payslips.data, payslipsCurrentYear.data]);
  const slip = latestPayslip(mergedPayslips);
  const attendance = monthAttendance(days, now);
  const hours = weekHours(days, now);
  const tasks = useMemo(
    () => buildTasks(leaveRequests.data ?? [], attendanceRequests.data ?? []),
    [leaveRequests.data, attendanceRequests.data],
  );
  const events = useMemo(
    () =>
      buildEvents({
        upcoming,
        dateOfBirth: headline.dateOfBirth,
        joinDate: headline.joinDate,
        announcementTitle: announcement?.title ?? null,
        today: now,
      }),
    [upcoming, headline.dateOfBirth, headline.joinDate, announcement?.title, now],
  );

  const refresh = () => {
    void profile.refetch();
    void board.refetch();
    void leaveSummary.refetch();
    void leaveRequests.refetch();
    void attendanceRequests.refetch();
    void payslips.refetch();
    void payslipsCurrentYear.refetch();
    void policy.refetch();
  };

  return {
    now,
    headline,
    today,
    board: board.data,
    boardQuery: board,
    profileQuery: profile,
    holiday,
    announcement,
    leaveTypes,
    leaveTotal: leaveBalanceTotal(leaveTypes),
    approvedLeave,
    slip,
    attendance,
    hours,
    tasks,
    events,
    refresh,
    loading:
      profile.isLoading ||
      board.isLoading ||
      leaveSummary.isLoading ||
      leaveRequests.isLoading ||
      attendanceRequests.isLoading,
  };
}
