import { ROLES } from '@/constants/role.constants';
import { PERMISSIONS } from '@/permissions/permissions';

import { DASHBOARD_WIDGETS as W } from '../dashboardWidgets';
import { CAREERS_SCREENS, MEMBER_SCREENS as E } from '../member/member.screens';
import { MY_DAY_WIDGETS } from '../member/member.role';
import type { RoleDefinition } from '../role.types';

import { asZone, EMS_SECTION, mySpaceSections, OLD_HOME, teamSections } from '../hrmsOldSidebar';
import { MANAGER_SCREENS as S } from './manager.screens';
import { MY_SPACE_SCREENS as M } from './my-space';

const { APPROVAL, DASHBOARD, EMPLOYEE } = PERMISSIONS;

/** L2 · own department. Screens: M-1 → M-14 plus My Space in docs/product/screen-map.md. */
export const managerRole: RoleDefinition = {
  id: ROLES.MANAGER,
  name: 'Manager',
  level: 2,
  permissions: [DASHBOARD.VIEW, EMPLOYEE.VIEW_DEPARTMENT, EMPLOYEE.EXPORT, APPROVAL.ACT],
  screens: [...Object.values(S), ...Object.values(M), ...CAREERS_SCREENS],
  navigation: {
    home: OLD_HOME,
    sections: [
      asZone(
        'my-space',
        'My Space',
        mySpaceSections({
          profile: M.myProfile.key,
          attendance: M.attendanceCalendar.key,
          leave: M.applyLeave.key,
          payslips: M.payslipsAndTax.key,
          policy: M.policiesAndAnnouncements.key,
          induction: M.myInduction.key,
          exit: M.resignation.key,
          myExitStatus: M.myExitStatus.key,
          workHandover: M.workHandover.key,
          assetHandover: M.assetHandover.key,
          feedbackForm: M.feedbackForm.key,
          openOpportunities: E.openOpportunities.key,
          myCareerApplications: E.myCareerApplications.key,
          myCareerReferrals: E.myCareerReferrals.key,
          assets: M.myAssets.key,
          documents: M.myDocuments.key,
          claims: M.expenseClaims.key,
          performance: M.goalsAndReviews.key,
          training: M.learning.key,
          tickets: M.helpdesk.key,
          surveys: M.mySurveys.key,
          loans: M.loansAndAdvances.key,
          investment: M.investmentDeclaration.key,
        }),
      ),
      asZone(
        'team',
        'Team',
        teamSections({
          attendance: S.teamAttendance.key,
          leaveApprovals: S.leaveAndWfhApprovals.key,
          attendanceApprovals: S.regularizationReview.key,
          resignationApprovals: S.resignationApprovals.key,
          loanApprovals: S.loanApprovals.key,
          teamPerformance: S.teamPerformance.key,
          teamTraining: S.teamTraining.key,
        }),
      ),
      asZone('people', 'People', [
        {
          key: 'offboarding',
          label: 'Offboarding',
          items: [{ key: S.opsAssetHandover.key, label: 'Asset Handover' }],
        },
      ]),
      EMS_SECTION,
    ],
  },
  dashboard: [
    { widget: W.EMPLOYEE_GROWTH, colSpan: 12 },
    { widget: W.EMPLOYEE_WORKFORCE, colSpan: 5 },
    { widget: W.EMPLOYEE_RECENT_JOINERS, colSpan: 7 },
    { widget: W.EMPLOYEE_DIRECTORY, area: 'bottom', colSpan: 12 },
    ...MY_DAY_WIDGETS.map((widget) => ({ widget, area: 'aside' as const })),
  ],
};
