import { describe, expect, it } from 'vitest';

import {
  canClearHandover,
  HANDOVER_STATUS,
  mapAssetHandoverStatusLabel,
  requiresExceptionRemarks,
} from './assetHandoverStatus';

describe('mapAssetHandoverStatusLabel', () => {
  it('maps approved package to Returned', () => {
    expect(mapAssetHandoverStatusLabel('APPROVED', 3, 0)).toBe(HANDOVER_STATUS.cleared);
  });

  it('maps pending approval to Pending Verification', () => {
    expect(mapAssetHandoverStatusLabel('PENDING_APPROVAL', 2, 0)).toBe(
      HANDOVER_STATUS.pendingVerification,
    );
  });

  it('treats empty checklist as Not Started', () => {
    expect(mapAssetHandoverStatusLabel('Draft', 0, 0)).toBe(HANDOVER_STATUS.notStarted);
    expect(mapAssetHandoverStatusLabel(null, 0, 0)).toBe(HANDOVER_STATUS.notStarted);
  });

  it('treats draft with pending assets as In Progress', () => {
    expect(mapAssetHandoverStatusLabel('Draft', 4, 2)).toBe(HANDOVER_STATUS.inProgress);
  });
});

describe('canClearHandover', () => {
  it('allows approve when assets remain pending (auto-marked on approve)', () => {
    expect(
      canClearHandover({ packageStatus: 'PENDING_APPROVAL', pendingAssets: 1, openExceptions: 0 }).ok,
    ).toBe(true);
  });

  it('blocks clearance when exceptions are open', () => {
    expect(
      canClearHandover({ packageStatus: 'PENDING_APPROVAL', pendingAssets: 0, openExceptions: 2 }).ok,
    ).toBe(false);
  });

  it('allows clearance when pending verification and exceptions cleared', () => {
    expect(
      canClearHandover({ packageStatus: 'PENDING_APPROVAL', pendingAssets: 0, openExceptions: 0 }).ok,
    ).toBe(true);
  });

  it('does not clear from Draft/submit alone', () => {
    expect(canClearHandover({ packageStatus: 'Draft', pendingAssets: 0, openExceptions: 0 }).ok).toBe(
      false,
    );
  });
});

describe('requiresExceptionRemarks', () => {
  it('requires remarks for damaged or missing', () => {
    expect(requiresExceptionRemarks('Damaged')).toBe(true);
    expect(requiresExceptionRemarks('Missing')).toBe(true);
    expect(requiresExceptionRemarks('Good')).toBe(false);
  });
});

describe('rejected recovery labels', () => {
  it('maps REJECTED to In Progress never Returned', () => {
    expect(mapAssetHandoverStatusLabel('REJECTED', 3, 2)).toBe(HANDOVER_STATUS.inProgress);
    expect(mapAssetHandoverStatusLabel('REJECTED', 3, 2)).not.toBe(HANDOVER_STATUS.cleared);
  });
});
