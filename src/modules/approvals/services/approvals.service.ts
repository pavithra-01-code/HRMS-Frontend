import { companyLoansApi } from '@/services/hrms/companyLoans';
import {
  attendanceApprovalsApi,
  leaveApprovalsApi,
  resignationApprovalsApi,
} from '@/services/hrms/teamApprovals';

import type { ApprovalDecision } from '../constants/approvals.constants';
import type { ApprovalDecisionPayload, ApprovalInbox, ApprovalItem } from '../types/approvals.types';

type Tagged = ApprovalItem & {
  _source: 'leave' | 'attendance' | 'resignation' | 'loan';
  _canHr?: boolean;
};

async function loadTagged(): Promise<Tagged[]> {
  const [leaveBoard, attendanceRows, resignationBoard, loanRows] = await Promise.all([
    leaveApprovalsApi.board({}).catch(() => ({
      items: [],
      pending: 0,
      approved: 0,
      rejected: 0,
      total: 0,
    })),
    attendanceApprovalsApi.list({}).catch(() => []),
    resignationApprovalsApi.list({}).catch(() => ({ items: [] })),
    companyLoansApi.hrQueue().catch(() => []),
  ]);

  const leaveItems: Tagged[] = (leaveBoard.items ?? []).map((row) => ({
    id: row.id,
    type: 'LEAVE',
    title: `${row.leaveTypeName} · ${row.employeeName}`,
    summary: `${row.startDate} → ${row.endDate} · ${row.totalDays} day(s). ${row.reason || ''}`.trim(),
    requester: {
      id: row.id,
      code: row.employeeCode,
      fullName: row.employeeName,
      designation: '',
      departmentName: row.department,
    },
    submittedAt: row.submitted,
    dueAt: row.endDate,
    level: 1,
    _source: 'leave',
  }));

  const attendanceItems: Tagged[] = (attendanceRows ?? []).map((row) => ({
    id: row.id,
    type: 'REGULARIZATION',
    title: `${row.typeLabel || row.regularizationType} · ${row.employeeName}`,
    summary: `${row.attendanceDate}. ${row.reason || ''}`.trim(),
    requester: {
      id: row.id,
      code: row.employeeCode,
      fullName: row.employeeName,
      designation: row.designation,
      departmentName: '',
    },
    submittedAt: row.attendanceDate,
    dueAt: row.endDate ?? row.attendanceDate,
    level: 1,
    _source: 'attendance',
  }));

  const resignationItems: Tagged[] = (resignationBoard.items ?? []).map((row) => ({
    id: row.id,
    type: 'DOCUMENT',
    title: `${row.separationType} · ${row.employeeName}`,
    summary: `${row.caseNumber} · ${row.nextAction}`,
    requester: {
      id: row.id,
      code: row.employeeCode,
      fullName: row.employeeName,
      designation: '',
      departmentName: '',
    },
    submittedAt: row.lastWorkingDate ?? new Date().toISOString(),
    dueAt: row.lastWorkingDate ?? new Date().toISOString(),
    level: row.canHrDecide ? 3 : 2,
    _source: 'resignation',
    _canHr: row.canHrDecide,
  }));

  const loanItems: Tagged[] = (loanRows ?? []).map((row) => ({
    id: row.publicId,
    type: 'LOAN',
    title: `${row.loanType} · ${row.employeeName}`,
    summary: `${row.requestNumber} · ${row.policyName} · ₹${row.requestedAmount.toLocaleString('en-IN')} · ${row.tenureMonths} months · ${row.status}`,
    amount: row.requestedAmount,
    requester: {
      id: row.publicId,
      code: row.employeeCode,
      fullName: row.employeeName,
      designation: row.designationName,
      departmentName: row.departmentName,
    },
    submittedAt: row.appliedDate,
    dueAt: row.appliedDate,
    level: /hr approved|finance/i.test(row.status) ? 3 : 2,
    _source: 'loan',
  }));

  return [...leaveItems, ...attendanceItems, ...resignationItems, ...loanItems];
}

function isApprove(decision: ApprovalDecision | string): boolean {
  return String(decision).toUpperCase() === 'APPROVE' || String(decision).toUpperCase() === 'APPROVED';
}

export const approvalsService = {
  inbox: async (): Promise<ApprovalInbox> => {
    const items = await loadTagged();
    return {
      items: items.map(({ _source: _s, _canHr: _c, ...item }) => item),
      completedThisWeek: items.filter((i) => !/pend/i.test(i.summary)).length,
    };
  },

  decide: async ({ id, decision }: ApprovalDecisionPayload): Promise<undefined> => {
    const items = await loadTagged();
    const match = items.find((item) => item.id === id);
    const approve = isApprove(decision);
    const remarks = approve ? undefined : 'Rejected from Approvals inbox';

    if (match?._source === 'leave') {
      if (approve) await leaveApprovalsApi.approve(String(id));
      else await leaveApprovalsApi.reject(String(id), remarks ?? 'Rejected');
      return undefined;
    }
    if (match?._source === 'attendance' || match?.type === 'REGULARIZATION') {
      if (approve) await attendanceApprovalsApi.approve(String(id));
      else await attendanceApprovalsApi.reject(String(id), remarks ?? 'Rejected');
      return undefined;
    }
    if (match?._source === 'loan' || match?.type === 'LOAN') {
      await companyLoansApi.decideHrRequest(String(id), {
        action: approve ? 'Approve' : 'Reject',
        comments: remarks || (approve ? 'Approved from Approvals module' : 'Rejected from Approvals module'),
      });
      return undefined;
    }
    if (match?._source === 'resignation') {
      if (match._canHr) {
        if (approve) await resignationApprovalsApi.hrApprove(String(id));
        else await resignationApprovalsApi.hrReject(String(id), remarks ?? 'Rejected');
      } else if (approve) {
        await resignationApprovalsApi.managerApprove(String(id));
      } else {
        await resignationApprovalsApi.managerReject(String(id), remarks ?? 'Rejected');
      }
    }
    return undefined;
  },
};
