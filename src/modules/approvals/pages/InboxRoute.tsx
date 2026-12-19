import { ROLES } from '@/constants/role.constants';
import ApprovalsInbox from '@/roles/manager/home/ApprovalsInbox';
import { sortRolesByLevel } from '@/roles/roleRegistry';
import Approvals from '@/roles/super-admin/overview/Approvals';
import TeamLeadInbox from '@/roles/team-lead/home/ApprovalsInbox';
import { usePermissionStore } from '@/stores/permission/permission.store';

import ApprovalInboxPage from './ApprovalInboxPage';

/** Super Admin, HR, Manager and Team Lead share the live team approval APIs. */
export default function InboxRoute() {
  const roles = usePermissionStore((state) => state.roles);
  const primary = sortRolesByLevel(roles)[0];
  if (primary === ROLES.SUPER_ADMIN) return <Approvals />;
  if (primary === ROLES.HR_ADMIN || primary === ROLES.FINANCE) return <Approvals />;
  if (primary === ROLES.MANAGER) return <ApprovalsInbox />;
  if (primary === ROLES.TEAM_LEAD) return <TeamLeadInbox />;
  return <ApprovalInboxPage />;
}
