/** Employee exit timeline — parallel approvals are ONE grouped stage. */
export const EXIT_REQUEST_STEPS = [
  {
    key: 'resignation-submitted',
    label: 'Resignation Submitted',
    description: 'Pending',
  },
  {
    key: 'parallel-approvals',
    label: 'Approvals (Parallel)',
    description: 'Pending',
  },
  {
    key: 'exit-approved',
    label: 'Exit Request - Approved',
    description: 'Pending',
  },
  {
    key: 'lwd-confirmation',
    label: 'LWD Confirmation',
    description: 'Pending',
  },
  {
    key: 'departmental-clearance',
    label: 'Departmental Clearance',
    description: 'Pending',
  },
  {
    key: 'settlement-documents',
    label: 'Final Settlement and Exit Documents',
    description: 'Pending',
  },
  {
    key: 'final-approval',
    label: 'Final Approval',
    description: 'Pending',
  },
  {
    key: 'completed',
    label: 'Completed',
    description: 'Pending',
  },
] as const;

/**
 * Map case status → stepper index (0–7).
 * Index 1 = parallel approvals group (RM + DH + HR).
 */
export function exitRequestStepIndex(status?: string | null, lastAction?: string | null): number {
  const value = (status ?? '').trim();
  if (!value || value === 'Draft' || value === 'ClarificationRequested') return 0;
  if (value === 'Rejected') {
    return /hr|department|parallel/i.test(lastAction ?? '') ? 1 : 1;
  }
  if (
    value === 'PendingManagerReview' ||
    value === 'Submitted' ||
    value === 'PendingHrApproval' ||
    value === 'AwaitingApprovals' ||
    value === 'ApproverConfigurationRequired'
  ) {
    return 1;
  }
  if (value === 'Approved') return 2;
  if (value === 'NoticePeriod') return 3;
  if (value === 'ExitInProgress') return 4;
  if (value === 'SettlementInProgress') return 5;
  if (value === 'DocumentsReady' || value === 'OnHold') return 6;
  if (value === 'Completed') return 7;
  if (value.toLowerCase().includes('letter')) return 6;
  return 0;
}

export function exitRequestStepHint(
  index: number,
  current: number,
  status?: string | null,
  progressLabel?: string | null,
): string {
  if (index < current) return 'Completed';
  if (index === current) {
    if (status === 'ClarificationRequested' && index === 0) return 'Correction required';
    if (status === 'Rejected') return 'Rejected';
    if (index === 1) return progressLabel || 'In progress';
    if (index === 0) return 'You are here';
    return 'In progress';
  }
  return 'Pending';
}
