import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { ApprovalDecision, ApprovalType } from '../constants/approvals.constants';

export interface ApprovalRequester extends EmployeeRef {
  designation: string;
  departmentName: string;
}

export interface ApprovalItem {
  id: ID;
  type: ApprovalType;
  title: string;
  summary: string;
  requester: ApprovalRequester;
  submittedAt: string;
  dueAt: string;
  /** Approval level this item waits at (1 = team lead, 2 = manager, 3 = HR). */
  level: number;
  /** Money involved, e.g. an expense claim. */
  amount?: number;
}

export interface ApprovalInbox {
  items: ApprovalItem[];
  completedThisWeek: number;
}

export interface ApprovalDecisionPayload {
  id: ID;
  decision: ApprovalDecision;
  title: string;
}
