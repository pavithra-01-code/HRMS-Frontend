import { useCallback, useState } from 'react';

import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { useApplyIndiaConfigurationMapping } from './useGlobalPayroll';

/** Shared India → GP sync used by configuration-workspace modules. */
export function useIndiaConfigurationSync(onSynced?: () => Promise<void> | void) {
  const applyIndia = useApplyIndiaConfigurationMapping();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const syncFromIndiaPayroll = useCallback(async () => {
    setError(null);
    setMessage(null);
    try {
      const result = await applyIndia.mutateAsync({ includeWarnings: true });
      await onSynced?.();
      const warningHint =
        result.warnings.length > 0 ? ` · ${result.warnings.length} warning(s)` : '';
      setMessage(
        `Synced from India Payroll: created ${result.createdCount}, skipped ${result.skippedCount}${warningHint}. Draft until Publish.`,
      );
      if (result.createdCount === 0 && result.skippedCount === 0) {
        setError(
          result.warnings[0] ??
            'No India Payroll source rows were found for this company. Open /ops/payroll/configuration first, then sync again.',
        );
      }
      return result;
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    }
  }, [applyIndia, onSynced]);

  return {
    syncFromIndiaPayroll,
    isSyncing: applyIndia.isPending,
    syncMessage: message,
    syncError: error,
    clearSyncFeedback: () => {
      setMessage(null);
      setError(null);
    },
  };
}
