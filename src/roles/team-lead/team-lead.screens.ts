import {
  Award,
  CalendarCheck,
  CalendarClock,
  ClipboardCheck,
  DoorOpen,
  NotebookPen,
  SquareKanban,
  Target,
  Users,
} from 'lucide-react';

import type { RoleScreen } from '../role.types';

/** Team Lead screens from the design whose module is not built yet (docs/product/screen-map.md). */
export const TEAM_LEAD_SCREENS = {
  shiftRoster: {
    key: 'team-lead.shift-roster',
    code: 'TL-4',
    title: 'Shift Roster',
    path: '/shifts/roster',
    icon: CalendarClock,
    load: () => import('./team/ShiftRoster'),
  },
  regularizationReview: {
    key: 'team-lead.regularization-review',
    code: 'TL-5',
    title: 'Regularization Review',
    path: '/attendance/regularizations',
    icon: ClipboardCheck,
    load: () => import('./team/RegularizationReview'),
  },
  leaveAndWfhApprovals: {
    key: 'team-lead.leave-and-wfh-approvals',
    code: 'TL-6',
    title: 'Leave & WFH Approvals',
    path: '/leave/approvals',
    icon: CalendarCheck,
    load: () => import('./team/LeaveAndWfhApprovals'),
  },
  resignationApprovals: {
    key: 'team-lead.resignation-approvals',
    code: 'TL-6b',
    title: 'Offboarding Approvals',
    path: '/team/resignations',
    icon: DoorOpen,
    load: () => import('./team/ResignationApprovals'),
  },
  assetApprovals: {
    key: 'team-lead.asset-approvals',
    code: 'TL-6c',
    title: 'Asset Approvals',
    path: '/ops/team/asset-approvals',
    icon: ClipboardCheck,
    load: () =>
      import('@/roles/hr-admin/addons/assets').then((module) => ({
        default: module.AssetApprovalsPage,
      })),
  },
  overtimeApprovals: {
    key: 'team-lead.overtime-approvals',
    code: 'TL-6e',
    title: 'Overtime Approvals',
    path: '/ops/team/overtime-approvals',
    icon: CalendarClock,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.OvertimeApprovalsPage,
      })),
  },
  incentiveApprovals: {
    key: 'team-lead.incentive-approvals',
    code: 'TL-6f',
    title: 'Incentive Approval',
    path: '/ops/team/incentive-approvals',
    icon: Award,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.IncentiveApprovalsPage,
      })),
  },
  loanApprovals: {
    key: 'team-lead.loan-approvals',
    code: 'TL-6g',
    title: 'Loan Approvals',
    path: '/ops/team/loan-approvals',
    icon: ClipboardCheck,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.LoanApprovalsPage,
      })),
  },
  teamTraining: {
    key: 'team-lead.team-training',
    code: 'TL-6h',
    title: 'Team Training',
    path: '/ops/team/training',
    icon: Target,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.TeamTrainingPage,
      })),
  },
  teamPerformance: {
    key: 'team-lead.team-performance',
    code: 'TL-6i',
    title: 'Team Performance',
    path: '/ops/team/performance',
    icon: Target,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.TeamPerformancePage,
      })),
  },
  expenseApprovals: {
    key: 'team-lead.expense-approvals',
    code: 'TL-6d',
    title: 'Expense Approvals',
    path: '/ops/team/expense-approvals',
    icon: ClipboardCheck,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.ExpenseApprovalsPage,
      })),
  },
  teamAttendance: {
    key: 'team-lead.team-attendance',
    code: 'TL-3b',
    title: 'Team Attendance',
    path: '/team/attendance',
    icon: Users,
    load: () => import('./team/TeamAttendance'),
  },
  goalsAndCheckIns: {
    key: 'team-lead.goals-and-check-ins',
    code: 'TL-7',
    title: 'Goals & Check-ins',
    path: '/performance/check-ins',
    icon: Target,
    load: () => import('./growth/GoalsAndCheckIns'),
  },
  oneOnOneNotes: {
    key: 'team-lead.one-on-one-notes',
    code: 'TL-8',
    title: '1:1 Notes',
    path: '/performance/one-on-ones',
    icon: NotebookPen,
    load: () => import('./growth/OneOnOneNotes'),
  },
  kudosAndRecognition: {
    key: 'team-lead.kudos-and-recognition',
    code: 'TL-9',
    title: 'Kudos & Recognition',
    path: '/engagement/kudos',
    icon: Award,
    load: () => import('./growth/KudosAndRecognition'),
  },
  taskBoard: {
    key: 'team-lead.task-board',
    code: 'TL-10',
    title: 'Task Board',
    path: '/tasks',
    icon: SquareKanban,
    load: () => import('./growth/TaskBoard'),
  },
} as const satisfies Record<string, RoleScreen>;
