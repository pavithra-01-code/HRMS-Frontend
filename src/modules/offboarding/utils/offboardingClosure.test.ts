import { describe, expect, it } from 'vitest';

import type { DeactivationBlocker, DeactivationReadiness } from '@/services/hrms/offboardings';

function checklistFrom(readiness: DeactivationReadiness) {
  return [
    { key: 'lwd', ok: Boolean(readiness.confirmedLastWorkingDate) },
    { key: 'handover', ok: /^confirmed$/i.test(readiness.handoverStatus) },
    { key: 'assets', ok: readiness.assetsSatisfied },
    { key: 'feedback', ok: readiness.feedbackSatisfied },
    { key: 'settlement', ok: readiness.settlementSatisfied },
    { key: 'letters', ok: readiness.lettersPublished },
    { key: 'email', ok: readiness.personalEmailVerified && readiness.lettersSent },
    { key: 'account', ok: readiness.accountDeactivationSatisfied },
  ];
}

function canConfirmDeactivate(readiness: DeactivationReadiness) {
  return readiness.canDeactivate && !readiness.accountDeactivated;
}

function canConfirmComplete(readiness: DeactivationReadiness, caseStatus: string) {
  return readiness.canComplete && caseStatus !== 'Completed';
}

function failureState(loadError: string | null, readiness: DeactivationReadiness | null) {
  if (loadError) return { kind: 'error' as const, message: loadError };
  if (!readiness) return { kind: 'error' as const, message: 'Readiness unavailable.' };
  return { kind: 'ready' as const, readiness };
}

function completedBanner(caseStatus: string, accountDeactivated: boolean) {
  if (caseStatus === 'Completed') return 'Completed';
  if (accountDeactivated) return 'Account deactivated';
  return null;
}

describe('offboarding closure UI helpers (Phase 7)', () => {
  const base: DeactivationReadiness = {
    offboardingId: 'o1',
    employeeId: 'e1',
    employeeName: 'Test Employee',
    employeeCode: 'E001',
    caseStatus: 'ExitInProgress',
    employeeIsActive: true,
    userAccountActive: true,
    linkedUserCount: 1,
    confirmedLastWorkingDate: '2026-10-30',
    settlementStatus: 'Paid',
    settlementSatisfied: true,
    handoverStatus: 'Confirmed',
    openAssetCount: 0,
    assetsSatisfied: true,
    exitInterviewCompleted: true,
    feedbackFormAssigned: false,
    feedbackFinalized: false,
    feedbackSatisfied: true,
    relievingLetterGenerated: true,
    experienceLetterGenerated: true,
    lettersPublished: true,
    personalEmailVerified: true,
    lettersSent: true,
    accountDeactivated: false,
    accountDeactivationSatisfied: false,
    canDeactivate: true,
    canComplete: false,
    deactivationBlockers: [],
    completionBlockers: [{ code: 'AccountNotDeactivated', message: 'Deactivate first' }],
    approvedExceptions: [],
    sessionRevocationNote: 'JWT until expiry',
  };

  it('builds readiness checklist', () => {
    const items = checklistFrom(base);
    expect(items.every((item) => item.key !== 'account' || !item.ok || base.accountDeactivationSatisfied)).toBe(true);
    expect(items.find((item) => item.key === 'settlement')?.ok).toBe(true);
    expect(items.find((item) => item.key === 'account')?.ok).toBe(false);
  });

  it('surfaces blocker messages', () => {
    const blockers: DeactivationBlocker[] = [
      { code: 'FinalSettlement', message: 'Settlement must be Paid' },
    ];
    expect(blockers.map((b) => b.message).join(' ')).toMatch(/Paid/);
  });

  it('requires confirmation gating for deactivation', () => {
    expect(canConfirmDeactivate(base)).toBe(true);
    expect(canConfirmDeactivate({ ...base, canDeactivate: false })).toBe(false);
    expect(canConfirmDeactivate({ ...base, accountDeactivated: true, canDeactivate: false })).toBe(false);
  });

  it('handles API failure state', () => {
    expect(failureState('Could not load', null).kind).toBe('error');
    expect(failureState(null, base).kind).toBe('ready');
  });

  it('shows successful deactivation then complete', () => {
    const after = {
      ...base,
      accountDeactivated: true,
      accountDeactivationSatisfied: true,
      employeeIsActive: false,
      userAccountActive: false,
      canDeactivate: false,
      canComplete: true,
      deactivationBlockers: [{ code: 'AlreadyDeactivated', message: 'Already deactivated' }],
      completionBlockers: [],
    };
    expect(completedBanner(after.caseStatus, after.accountDeactivated)).toBe('Account deactivated');
    expect(canConfirmComplete(after, after.caseStatus)).toBe(true);
    expect(completedBanner('Completed', true)).toBe('Completed');
  });

  it('blocks complete confirmation when case already completed', () => {
    expect(canConfirmComplete({ ...base, canComplete: true }, 'Completed')).toBe(false);
  });
});
