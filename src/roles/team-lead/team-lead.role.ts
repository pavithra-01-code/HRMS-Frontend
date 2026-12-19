import { ROLES } from '@/constants/role.constants';
import { PERMISSIONS } from '@/permissions/permissions';

import { DASHBOARD_WIDGETS as W } from '../dashboardWidgets';
import { CAREERS_SCREENS, MEMBER_SCREENS as E } from '../member/member.screens';
import { MY_DAY_WIDGETS } from '../member/member.role';
import type { RoleDefinition } from '../role.types';

import { asZone, EMS_SECTION, mySpaceSections, OLD_HOME, teamSections } from '../hrmsOldSidebar';
import { MY_SPACE_SCREENS as M } from './my-space';
import { TEAM_LEAD_SCREENS as S } from './team-lead.screens';

const { APPROVAL, DASHBOARD, EMPLOYEE } = PERMISSIONS;

/** L3 · own team. Screens: TL-1 → TL-10 plus My Space in docs/product/screen-map.md. */
export const teamLeadRole: RoleDefinition = {
  id: ROLES.TEAM_LEAD,
  name: 'Team Lead',
  level: 3,
  permissions: [DASHBOARD.VIEW, EMPLOYEE.VIEW_TEAM, APPROVAL.ACT],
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
      EMS_SECTION,
    ],
  },
  dashboard: [
    { widget: W.EMPLOYEE_WORKFORCE, colSpan: 5 },
    { widget: W.EMPLOYEE_RECENT_JOINERS, colSpan: 7 },
    { widget: W.EMPLOYEE_DIRECTORY, colSpan: 12 },
    ...MY_DAY_WIDGETS.map((widget) => ({ widget, area: 'aside' as const })),
  ],
};
