/** Maps backend loan application statuses to employee-facing labels. */
export function employeeLoanStatusLabel(status: string | null | undefined): string {
  const raw = (status || '').trim();
  const key = raw.toLowerCase();

  if (!key) return 'Unknown';
  if (key === 'draft') return 'Draft';
  if (key === 'submitted' || key === 'pending' || key === 'pending approval' || key === 'hr review' || key === 'manager review') {
    return 'Under Approval';
  }
  if (key === 'request information' || key === 'action required') return 'Action Required';
  if (key.includes('reject')) return 'Rejected';
  if (key === 'finance review') {
    return 'Under Approval';
  }
  // HR / Finance sanctioned — waiting for payment (shows on Disbursement tab).
  if (
    key === 'hr approved' ||
    key === 'finance approved' ||
    key === 'awaiting disbursement' ||
    key === 'approved' ||
    key === 'disbursementpending' ||
    key === 'disbursement pending' ||
    key === 'disbursement processing'
  ) {
    return 'Approved – Pending Disbursement';
  }
  if (key === 'processing') return 'Disbursement Processing';
  if (key === 'disbursed') return 'Disbursed';
  if (key === 'active' || key === 'partiallyrepaid' || key === 'partially repaid') return 'Active Loan';
  if (key === 'closed' || key === 'settled') return 'Closed';
  return raw;
}

export function isLoanAwaitingDisbursement(status: string | null | undefined): boolean {
  const key = (status || '').toLowerCase().trim();
  return (
    key === 'awaiting disbursement' ||
    key === 'approved' ||
    key === 'disbursementpending' ||
    key === 'disbursement pending' ||
    key === 'finance approved' ||
    key === 'hr approved'
  );
}
