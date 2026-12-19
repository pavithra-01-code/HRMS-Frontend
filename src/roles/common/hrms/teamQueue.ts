import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { companyLoanKeys, companyLoansApi, type HrQueueItem } from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';
import {
  attendanceApprovalsApi,
  leaveApprovalsApi,
  resignationApprovalsApi,
  teamApprovalKeys,
  type AttendanceApprovalRow,
  type LeaveApprovalRow,
  type ResignationApprovalRow,
} from '@/services/hrms/teamApprovals';

import { formatDay, prettyRequestStatus } from './statusLabel';

export type QueueKind = 'Leave' | 'Attendance' | 'Resignation' | 'Loan';

export type QueueRow = {
  id: string;
  kind: QueueKind;
  who: string;
  code: string;
  detail: string;
  status: string;
  canApprove: boolean;
};

function mapLeave(row: LeaveApprovalRow): QueueRow {
  return {
    id: row.id,
    kind: 'Leave',
    who: row.employeeName,
    code: row.employeeCode,
    detail: `${row.leaveTypeName} · ${formatDay(row.startDate)} – ${formatDay(row.endDate)} · ${row.totalDays}d · ${row.reason}`,
    status: prettyRequestStatus(row.status),
    canApprove: row.canApprove && prettyRequestStatus(row.status) === 'Pending',
  };
}

function mapAttendance(row: AttendanceApprovalRow): QueueRow {
  return {
    id: row.id,
    kind: 'Attendance',
    who: row.employeeName,
    code: row.employeeCode,
    detail: `${row.typeLabel || row.regularizationType} · ${formatDay(row.attendanceDate)} · ${row.reason}`,
    status: prettyRequestStatus(row.status),
    canApprove: row.canApprove && prettyRequestStatus(row.status) === 'Pending',
  };
}

function mapResignation(row: ResignationApprovalRow): QueueRow {
  return {
    id: row.id,
    kind: 'Resignation',
    who: row.employeeName,
    code: row.employeeCode,
    detail: `${row.caseNumber} · ${row.separationType} · LWD ${formatDay(row.lastWorkingDate)} · ${row.nextAction}`,
    status: prettyRequestStatus(row.status),
    canApprove:
      prettyRequestStatus(row.status) === 'Pending' && (row.canManagerDecide || row.canHrDecide),
  };
}

function mapLoan(row: HrQueueItem): QueueRow {
  const pending =
    /submitted|pending|review|request information|hr approved|finance review/i.test(row.status) &&
    !/reject|disburs|active|closed/i.test(row.status);
  return {
    id: row.publicId,
    kind: 'Loan',
    who: row.employeeName,
    code: row.employeeCode,
    detail: `${row.requestNumber} · ${row.loanType} · ${row.policyName} · ₹${row.requestedAmount.toLocaleString('en-IN')} · ${row.tenureMonths}m`,
    status: pending ? 'Pending' : prettyRequestStatus(row.status),
    canApprove: pending,
  };
}

export function useTeamQueues() {
  const leave = useQuery({
    queryKey: teamApprovalKeys.leave({}),
    queryFn: () => leaveApprovalsApi.board({}),
  });
  const attendance = useQuery({
    queryKey: teamApprovalKeys.attendance({}),
    queryFn: () => attendanceApprovalsApi.list({}),
  });
  const resignation = useQuery({
    queryKey: teamApprovalKeys.resignation({}),
    queryFn: () => resignationApprovalsApi.list({}),
  });
  const loans = useQuery({
    queryKey: companyLoanKeys.hrQueue(),
    queryFn: () => companyLoansApi.hrQueue(),
  });

  const rows: QueueRow[] = [
    ...(leave.data?.items ?? []).map(mapLeave),
    ...(attendance.data ?? []).map(mapAttendance),
    ...(resignation.data?.items ?? []).map(mapResignation),
    ...(loans.data ?? []).map(mapLoan),
  ];

  const error =
    (leave.isError && getErrorMessage(leave.error)) ||
    (attendance.isError && getErrorMessage(attendance.error)) ||
    (resignation.isError && getErrorMessage(resignation.error)) ||
    (loans.isError && getErrorMessage(loans.error)) ||
    null;

  return {
    rows,
    loading: leave.isLoading || attendance.isLoading || resignation.isLoading || loans.isLoading,
    error,
    leave,
    attendance,
    resignation,
    loans,
  };
}

export function useTeamQueueDecision() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      row,
      approve,
      remarks,
    }: {
      row: QueueRow;
      approve: boolean;
      remarks?: string;
    }) => {
      const note = remarks?.trim();
      if (row.kind === 'Leave') {
        if (approve) await leaveApprovalsApi.approve(row.id, note);
        else await leaveApprovalsApi.reject(row.id, note || 'Rejected');
        return;
      }
      if (row.kind === 'Attendance') {
        if (approve) await attendanceApprovalsApi.approve(row.id, note);
        else await attendanceApprovalsApi.reject(row.id, note || 'Rejected');
        return;
      }
      if (row.kind === 'Loan') {
        await companyLoansApi.decideHrRequest(row.id, {
          action: approve ? 'Approve' : 'Reject',
          comments: note || (approve ? 'Approved from Approvals inbox' : 'Rejected from Approvals inbox'),
        });
        return;
      }
      const board = await resignationApprovalsApi.list({});
      const item = board.items.find((entry) => entry.id === row.id);
      if (item?.canHrDecide) {
        if (approve) await resignationApprovalsApi.hrApprove(row.id, note);
        else await resignationApprovalsApi.hrReject(row.id, note || 'Rejected');
        return;
      }
      if (approve) await resignationApprovalsApi.managerApprove(row.id, note);
      else await resignationApprovalsApi.managerReject(row.id, note || 'Rejected');
    },
    onSuccess: async (_, { approve }) => {
      notify.success(approve ? 'Request approved' : 'Request rejected');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['team-leave-approvals'] }),
        queryClient.invalidateQueries({ queryKey: ['team-attendance-approvals'] }),
        queryClient.invalidateQueries({ queryKey: ['team-resignation-approvals'] }),
        queryClient.invalidateQueries({ queryKey: companyLoanKeys.hrQueue() }),
        queryClient.invalidateQueries({ queryKey: companyLoanKeys.all }),
      ]);
    },
    onError: (error) => notify.error(error, 'Could not record the decision'),
  });
}
