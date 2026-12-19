/** UI labels for Asset Handover (package DB status remains Draft / PENDING_APPROVAL / APPROVED). */

export const HANDOVER_STATUS = {
  notStarted: 'Not Started',
  inProgress: 'In Progress',
  pendingVerification: 'Pending Verification',
  /** Package APPROVED — board + member rows show Returned. */
  cleared: 'Returned',
} as const;

export type HandoverStatusLabel = (typeof HANDOVER_STATUS)[keyof typeof HANDOVER_STATUS];

export function mapAssetHandoverStatusLabel(
  packageStatus: string | null | undefined,
  assignedCount: number,
  pendingCount: number,
): HandoverStatusLabel {
  if (packageStatus?.toUpperCase() === 'APPROVED') return HANDOVER_STATUS.cleared;
  if (packageStatus?.toUpperCase() === 'PENDING_APPROVAL') return HANDOVER_STATUS.pendingVerification;
  if (!packageStatus || assignedCount === 0) return HANDOVER_STATUS.notStarted;
  if (pendingCount > 0 || packageStatus === 'Draft' || packageStatus === 'REJECTED') {
    return HANDOVER_STATUS.inProgress;
  }
  return HANDOVER_STATUS.inProgress;
}

export function canClearHandover(input: {
  packageStatus: string;
  pendingAssets: number;
  openExceptions: number;
}): { ok: boolean; reason?: string } {
  if (input.packageStatus !== 'PENDING_APPROVAL') {
    return { ok: false, reason: 'Checklist must be pending verification before clearance.' };
  }
  if (input.openExceptions > 0) {
    return { ok: false, reason: 'Open asset exceptions must be resolved or waived.' };
  }
  // Pending asset lines are auto-marked Returned on approve.
  void input.pendingAssets;
  return { ok: true };
}

export function requiresExceptionRemarks(condition: string | null | undefined): boolean {
  if (!condition) return false;
  const value = condition.trim().toLowerCase();
  return (
    value === 'damaged' ||
    value === 'missing' ||
    value === 'not assigned' ||
    value === 'incorrect assignment'
  );
}

export function historyActionLabel(action: string): string {
  switch (action) {
    case 'AssetHandoverSaved':
      return 'Checklist created / saved';
    case 'ExitAssetAdded':
      return 'Asset added';
    case 'ExitAssetReceived':
      return 'Return verified';
    case 'AssetExceptionRaised':
      return 'Exception raised';
    case 'AssetExceptionResolved':
      return 'Exception resolved';
    case 'AssetHandoverSubmitted':
      return 'Checklist submitted';
    case 'AssetHandoverApproved':
      return 'Clearance approved';
    case 'AssetHandoverRejected':
      return 'Handover rejected';
    case 'ChecklistItemDraftSaved':
      return 'Checklist line draft saved';
    case 'AssetEvidenceUploaded':
      return 'Evidence uploaded';
    default:
      return action;
  }
}
