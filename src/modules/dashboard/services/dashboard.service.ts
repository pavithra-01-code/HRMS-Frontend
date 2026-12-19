import { attendanceApi } from '@/services/hrms/attendance';
import { dashboardApi, type DashboardWorkspace } from '@/services/hrms/dashboard';
import { leaveApprovalsApi } from '@/services/hrms/teamApprovals';

import type {
  BirthdayWishPayload,
  DashboardKpi,
  LeaveDecisionPayload,
  MyAttendance,
  MyDay,
  OrganisationOverview,
  PunchPayload,
} from '../types/dashboard.types';

const emptyTrend = { thisMonth: [] as number[], lastMonth: [] as number[] };

function kpi(value: number, note: string, change = 0): DashboardKpi {
  return { value, change, trend: emptyTrend, note };
}

const emptyBreakdown = { present: 0, remote: 0, onLeave: 0, absent: 0 };

function emptyOverview(): OrganisationOverview {
  return {
    attendance: {
      today: { ...emptyBreakdown },
      week: { ...emptyBreakdown },
      month: { ...emptyBreakdown },
    },
    presentToday: kpi(0, 'No attendance data'),
    onLeaveAbsent: kpi(0, 'No leave data'),
    openPositions: kpi(0, 'No recruitment data'),
    pipeline: { stages: [], openRoles: 0, newApplicants: [], newApplicantsThisWeek: 0 },
    workHours: {
      week: { points: [], totalMinutes: 0, changeMinutes: 0 },
      month: { points: [], totalMinutes: 0, changeMinutes: 0 },
    },
    leaveRequests: [],
    featuredJob: {
      id: 'none',
      title: 'No featured role',
      summary: 'Recruitment funnel is available from the HRMS dashboard charts API.',
      tags: [],
      activeUntil: new Date().toISOString().slice(0, 10),
      applicants: 0,
      topCandidate: {
        id: 'none',
        code: '',
        fullName: '—',
        designation: '',
        stage: '',
      },
    },
    interviews: [],
    activities: [],
    birthdays: [],
  };
}

function mapWorkspace(workspace: DashboardWorkspace, recruitment: {
  applied: number;
  screened: number;
  interviewed: number;
  offered: number;
  joined: number;
}): OrganisationOverview {
  const base = emptyOverview();
  const { kpis, pending } = workspace;

  return {
    ...base,
    presentToday: kpi(
      kpis.attendanceToday,
      `${kpis.activeEmployees} active employees`,
      0,
    ),
    onLeaveAbsent: kpi(kpis.onLeaveToday, `${pending.pendingLeaveRequests} leave requests pending`),
    openPositions: kpi(kpis.openPositions, 'Open positions'),
    attendance: {
      today: {
        present: kpis.attendanceToday,
        remote: 0,
        onLeave: kpis.onLeaveToday,
        absent: Math.max(kpis.activeEmployees - kpis.attendanceToday - kpis.onLeaveToday, 0),
      },
      week: base.attendance.week,
      month: base.attendance.month,
    },
    pipeline: {
      stages: [
        { key: 'applied', label: 'Applied', count: recruitment.applied },
        { key: 'screened', label: 'Screened', count: recruitment.screened },
        { key: 'interviewed', label: 'Interviewed', count: recruitment.interviewed },
        { key: 'offered', label: 'Offered', count: recruitment.offered },
        { key: 'joined', label: 'Joined', count: recruitment.joined },
      ],
      openRoles: kpis.openPositions,
      newApplicants: [],
      newApplicantsThisWeek: recruitment.applied,
    },
    leaveRequests: (pending.recentActions ?? [])
      .filter((a) => /leave/i.test(a.module) || /leave/i.test(a.actionType))
      .slice(0, 8)
      .map((a) => ({
        id: a.entityId,
        employee: {
          id: a.entityId,
          code: '',
          fullName: a.requestedBy,
          designation: a.module,
        },
        leaveType: a.actionType,
        days: 1,
        from: a.requestedDate?.slice(0, 10) ?? '',
        to: a.requestedDate?.slice(0, 10) ?? '',
        reason: a.description,
        stage: a.module,
      })),
    activities: (pending.recentActions ?? []).slice(0, 10).map((a) => ({
      id: a.entityId,
      actor: {
        id: a.entityId,
        code: '',
        fullName: a.requestedBy || 'System',
      },
      action: a.description,
      target: a.module,
      at: a.requestedDate,
    })),
  };
}

function todayAnchor(): string {
  return new Date().toISOString().slice(0, 10);
}

export const dashboardService = {
  organisation: async (): Promise<OrganisationOverview> => {
    const [workspace, recruitment] = await Promise.all([
      dashboardApi.workspace(),
      dashboardApi.recruitment().catch(() => ({
        applied: 0,
        screened: 0,
        interviewed: 0,
        offered: 0,
        joined: 0,
      })),
    ]);
    return mapWorkspace(workspace, recruitment);
  },

  myDay: async (): Promise<MyDay> => {
    const board = await attendanceApi.daily(todayAnchor()).catch(() => null);
    const now = new Date();
    const shiftEnd = new Date(now);
    shiftEnd.setHours(18, 0, 0, 0);

    return {
      attendance: {
        location: board?.webPunchMessage || 'Office',
        distanceMeters: 0,
        clockedInAt: board?.isCheckedIn ? (board.activeCheckInUtc ?? now.toISOString()) : null,
        shiftEndsAt: shiftEnd.toISOString(),
        note: '',
      },
      schedule: [],
      upcoming: [],
    };
  },

  punch: async (payload: PunchPayload): Promise<MyAttendance> => {
    const anchor = todayAnchor();
    const board = await attendanceApi.daily(anchor);
    if (board.isCheckedIn || board.canCheckOut) {
      await attendanceApi.checkOut({ note: payload.note });
    } else {
      await attendanceApi.checkIn({ note: payload.note });
    }
    const next = await attendanceApi.daily(anchor);
    const now = new Date();
    const shiftEnd = new Date(now);
    shiftEnd.setHours(18, 0, 0, 0);
    return {
      location: next.webPunchMessage || 'Office',
      distanceMeters: 0,
      clockedInAt: next.isCheckedIn ? (next.activeCheckInUtc ?? now.toISOString()) : null,
      shiftEndsAt: shiftEnd.toISOString(),
      note: payload.note,
    };
  },

  decideLeave: async ({ id, decision }: LeaveDecisionPayload): Promise<undefined> => {
    if (String(decision).toUpperCase().startsWith('APPROV')) {
      await leaveApprovalsApi.approve(String(id));
    } else {
      await leaveApprovalsApi.reject(String(id), 'Rejected from dashboard');
    }
    return undefined;
  },

  sendBirthdayWish: async (_payload: BirthdayWishPayload): Promise<undefined> => {
    await Promise.resolve();
    return undefined;
  },

  raw: dashboardApi,
};
