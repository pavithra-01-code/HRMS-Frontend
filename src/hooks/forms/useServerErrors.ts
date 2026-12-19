import { useCallback } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { normalizeApiError } from '@/services/api/apiErrorHandler';

/** Returns a function that maps API field errors onto the form. True when any were applied. */
export function useServerErrors<TValues extends FieldValues>(
  form: Pick<UseFormReturn<TValues>, 'setError'>,
) {
  const { setError } = form;

  return useCallback(
    (error: unknown): boolean => {
      const { fieldErrors } = normalizeApiError(error);
      const entries = Object.entries(fieldErrors);
      entries.forEach(([field, message], index) =>
        setError(field as Path<TValues>, { type: 'server', message }, { shouldFocus: index === 0 }),
      );
      return entries.length > 0;
    },
    [setError],
  );
}
