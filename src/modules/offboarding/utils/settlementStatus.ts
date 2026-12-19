/** Align with ExitSettlementRules.SettlementComplete (Phase 6F+): Approved ≠ paid. */
export function settlementComplete(status?: string | null): boolean {
  if (!status?.trim()) return false;
  const value = status.trim().toLowerCase();
  if (value === 'uploaded' || value === 'approved') return false;
  return [
    'paid',
    'completed',
    'exceptionapproved',
    'verified',
    'not_required',
    'processed',
  ].includes(value);
}
