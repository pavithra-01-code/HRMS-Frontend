import {
  APPROVAL_DECISIONS,
  APPROVAL_ENDPOINTS,
} from '@/modules/approvals/constants/approvals.constants';
import type { ApprovalItem } from '@/modules/approvals/types/approvals.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { createApprovalInbox } from '../data/approvals';
import { mockEmployees } from '../data/employees';
import type { MockUser } from '../data/users';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission, userCan } from './session';

const { APPROVAL } = PERMISSIONS;
const COMPLETED_THIS_WEEK = 14;

let items = createApprovalInbox();
let completed = COMPLETED_THIS_WEEK;

/** HR sees every request; managers their department's; team leads their team's. */
function visibleTo(user: MockUser, item: ApprovalItem): boolean {
  if (userCan(user, APPROVAL.VIEW_ALL)) return true;
  if (user.teamMemberIds?.length) return user.teamMemberIds.includes(item.requester.id);
  const requester = mockEmployees().find((employee) => employee.id === item.requester.id);
  return requester?.departmentId === user.departmentId;
}

export const approvalsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: APPROVAL_ENDPOINTS.inbox,
    handler: (request) => {
      const user = requirePermission(request, APPROVAL.VIEW_ALL, APPROVAL.ACT);
      return {
        data: {
          items: items.filter((item) => visibleTo(user, item)),
          completedThisWeek: completed,
        },
      };
    },
  },
  {
    method: 'POST',
    path: APPROVAL_ENDPOINTS.decision(':id'),
    handler: (request) => {
      const user = requirePermission(request, APPROVAL.VIEW_ALL, APPROVAL.ACT);
      const { decision } = request.body as { decision?: string };
      if (!APPROVAL_DECISIONS.some((value) => value === decision)) {
        throw new MockHttpError(422, { code: 'VALIDATION', message: 'Unknown decision' });
      }
      const item = items.find((candidate) => candidate.id === request.params.id);
      if (!item || !visibleTo(user, item)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Request not found' });
      }
      items = items.filter((candidate) => candidate.id !== item.id);
      completed += 1;
      return { status: 204 };
    },
  },
];
