import { House } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { DASHBOARD_ROUTES } from './constants/dashboard.constants';

const { DASHBOARD } = PERMISSIONS;

/**
 * Aggregator module: the role home (Dashboard, HR Dashboard, Department Dashboard,
 * Team Today, My Home). Renders `dashboard.widget` contributions from other modules.
 *
 * Until the attendance, leave and recruitment modules are built, their home widgets live here
 * and read the backend's dashboard summaries; they move to those modules when they ship.
 */
export const dashboardModule = defineModule({
  key: 'dashboard',
  name: 'Home',
  basePath: DASHBOARD_ROUTES.home,
  icon: House,
  enabledByDefault: true,
  permissions: Object.values(DASHBOARD),
  accessPermissions: [],
  navigation: [
    {
      key: 'dashboard.home',
      label: 'Home',
      path: DASHBOARD_ROUTES.home,
    },
  ],
  routes: () => import('./routes/dashboard.routes'),
  extensions: [
    {
      point: 'dashboard.widget',
      key: 'dashboard.present-today',
      title: 'Present today',
      order: 110,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/PresentTodayWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.on-leave-absent',
      title: 'On leave & absent',
      order: 120,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/OnLeaveAbsentWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.open-positions',
      title: 'Open positions',
      order: 130,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/OpenPositionsWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.recruitment-pipeline',
      title: 'Recruitment pipeline',
      order: 140,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/RecruitmentPipelineWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.work-hours',
      title: 'Member work hours',
      order: 150,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/WorkHoursWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.leave-requests',
      title: 'Leave requests',
      order: 160,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/LeaveRequestsWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.featured-job',
      title: 'Featured job opening',
      order: 170,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/FeaturedJobWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.interview-schedules',
      title: 'Schedules',
      order: 171,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/InterviewSchedulesWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.recent-activities',
      title: 'Recent activities',
      order: 172,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/RecentActivitiesWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.birthdays',
      title: 'Birthdays & anniversaries',
      order: 173,
      permission: DASHBOARD.VIEW,
      load: () => import('./components/widgets/BirthdaysWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.attendance-overview',
      title: 'Attendance overview',
      order: 175,
      permission: DASHBOARD.VIEW_ORGANISATION,
      load: () => import('./components/widgets/AttendanceOverviewWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.my-attendance',
      title: 'My attendance',
      order: 180,
      permission: DASHBOARD.VIEW,
      load: () => import('./components/widgets/MyAttendanceWidget'),
    },
    {
      point: 'dashboard.widget',
      key: 'dashboard.my-schedule',
      title: 'My schedule',
      order: 190,
      permission: DASHBOARD.VIEW,
      load: () => import('./components/widgets/MyScheduleWidget'),
    },
  ],
});
