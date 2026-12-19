import {
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  DoorOpen,
  Forward,
  Grid2x2,
  Grid3x3,
  PiggyBank,
  Receipt,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';

import type { RoleScreen } from '../role.types';

/** Manager screens from the design whose module is not built yet (docs/product/screen-map.md). */
export const MANAGER_SCREENS = {
  teamAttendance: {
    key: 'manager.team-attendance',
    code: 'M-3b',
    title: 'Team Attendance',
    path: '/team/attendance',
    icon: Users,
    load: () => import('@/roles/team-lead/team/TeamAttendance'),
  },
  leaveAndWfhApprovals: {
    key: 'manager.leave-and-wfh-approvals',
    code: 'M-5b',
    title: 'Leave & WFH Approvals',
    path: '/leave/approvals',
    icon: CalendarCheck,
    load: () => import('@/roles/team-lead/team/LeaveAndWfhApprovals'),
  },
  regularizationReview: {
    key: 'manager.regularization-review',
    code: 'M-4b',
    title: 'Regularization Review',
    path: '/attendance/regularizations',
    icon: ClipboardCheck,
    load: () => import('@/roles/team-lead/team/RegularizationReview'),
  },
  resignationApprovals: {
    key: 'manager.resignation-approvals',
    code: 'M-5c',
    title: 'Offboarding Approvals',
    path: '/team/resignations',
    icon: DoorOpen,
    load: () => import('@/roles/team-lead/team/ResignationApprovals'),
  },
  opsAssetHandover: {
    key: 'manager.ops-asset-handover',
    code: 'M-5e',
    title: 'Asset Handover',
    path: '/ops/offboarding/asset-handover',
    icon: BriefcaseBusiness,
    load: () =>
      import('@/roles/hr-admin/addons/offboarding').then((module) => ({
        default: module.AssetHandoverPage,
      })),
  },
  assetApprovals: {
    key: 'manager.asset-approvals',
    code: 'M-5d',
    title: 'Asset Approvals',
    path: '/ops/team/asset-approvals',
    icon: BriefcaseBusiness,
    load: () =>
      import('@/roles/hr-admin/addons/assets').then((module) => ({
        default: module.AssetApprovalsPage,
      })),
  },
  overtimeApprovals: {
    key: 'manager.overtime-approvals',
    code: 'M-5f',
    title: 'Overtime Approvals',
    path: '/ops/team/overtime-approvals',
    icon: CalendarDays,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.OvertimeApprovalsPage,
      })),
  },
  incentiveApprovals: {
    key: 'manager.incentive-approvals',
    code: 'M-5g',
    title: 'Incentive Approval',
    path: '/ops/team/incentive-approvals',
    icon: PiggyBank,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.IncentiveApprovalsPage,
      })),
  },
  loanApprovals: {
    key: 'manager.loan-approvals',
    code: 'M-5h',
    title: 'Loan Approvals',
    path: '/ops/team/loan-approvals',
    icon: Receipt,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.LoanApprovalsPage,
      })),
  },
  teamTraining: {
    key: 'manager.team-training',
    code: 'M-5i',
    title: 'Team Training',
    path: '/ops/team/training',
    icon: Target,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.TeamTrainingPage,
      })),
  },
  teamPerformance: {
    key: 'manager.team-performance',
    code: 'M-5j',
    title: 'Team Performance',
    path: '/ops/team/performance',
    icon: Target,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.TeamPerformancePage,
      })),
  },
  expenseApprovals: {
    key: 'manager.expense-approvals',
    code: 'M-5e',
    title: 'Expense Approvals',
    path: '/ops/team/expense-approvals',
    icon: Receipt,
    load: () =>
      import('@/roles/hr-admin/addons/workplace').then((module) => ({
        default: module.ExpenseApprovalsPage,
      })),
  },
  attendanceHeatmap: {
    key: 'manager.attendance-heatmap',
    code: 'M-4',
    title: 'Attendance Heatmap',
    path: '/attendance/heatmap',
    icon: Grid3x3,
    load: () => import('./my-department/AttendanceHeatmap'),
  },
  leaveCalendar: {
    key: 'manager.leave-calendar',
    code: 'M-5',
    title: 'Leave Calendar',
    path: '/leave/calendar',
    icon: CalendarDays,
    load: () => import('./my-department/LeaveCalendar'),
  },
  overtimeAndExpenseReview: {
    key: 'manager.overtime-and-expense-review',
    code: 'M-6',
    title: 'Overtime & Expense Review',
    path: '/expenses/review',
    icon: Receipt,
    load: () => import('./my-department/OvertimeAndExpenseReview'),
  },
  hiringRequisitions: {
    key: 'manager.hiring-requisitions',
    code: 'M-7',
    title: 'Hiring Requisitions',
    path: '/recruitment/requisitions',
    icon: BriefcaseBusiness,
    load: () => import('./talent/HiringRequisitions'),
  },
  interviewFeedback: {
    key: 'manager.interview-feedback',
    code: 'M-8',
    title: 'Interview Feedback',
    path: '/recruitment/interviews',
    icon: ClipboardCheck,
    load: () => import('./talent/InterviewFeedback'),
  },
  performanceCalibration: {
    key: 'manager.performance-calibration',
    code: 'M-9',
    title: 'Performance Calibration',
    path: '/performance/calibration',
    icon: Grid2x2,
    load: () => import('./talent/PerformanceCalibration'),
  },
  goalsAndOkrRollup: {
    key: 'manager.goals-and-okr-rollup',
    code: 'M-10',
    title: 'Goals & OKR Roll-up',
    path: '/performance/okrs',
    icon: Target,
    load: () => import('./talent/GoalsAndOkrRollup'),
  },
  promotionProposals: {
    key: 'manager.promotion-proposals',
    code: 'M-11',
    title: 'Promotion Proposals',
    path: '/performance/promotions',
    icon: TrendingUp,
    load: () => import('./talent/PromotionProposals'),
  },
  attritionRisk: {
    key: 'manager.attrition-risk',
    code: 'M-12',
    title: 'Attrition Risk',
    path: '/analytics/attrition',
    icon: TrendingDown,
    load: () => import('./insights/AttritionRisk'),
  },
  budgetVsHeadcount: {
    key: 'manager.budget-vs-headcount',
    code: 'M-13',
    title: 'Budget vs Headcount',
    path: '/analytics/budget',
    icon: PiggyBank,
    load: () => import('./insights/BudgetVsHeadcount'),
  },
  delegateApprovals: {
    key: 'manager.delegate-approvals',
    code: 'M-14',
    title: 'Delegate Approvals',
    path: '/inbox/delegations',
    icon: Forward,
    load: () => import('./insights/DelegateApprovals'),
  },
} as const satisfies Record<string, RoleScreen>;
