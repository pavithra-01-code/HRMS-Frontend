import { useMutation, type UseMutationOptions } from '@tanstack/react-query';

import type { ApiError } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';

export interface ApiMutationOptions<
  TData,
  TVariables,
  TContext = unknown,
> extends UseMutationOptions<TData, ApiError, TVariables, TContext> {
  successMessage?: string | ((data: TData, variables: TVariables) => string);
  errorTitle?: string;
  /** Suppress the automatic error toast. */
  silent?: boolean;
}

/**
 * useMutation with consistent success/error toasts. Validation errors that carry field errors
 * are left to the form (useServerErrors) instead of being toasted.
 */
export function useApiMutation<TData = unknown, TVariables = void, TContext = unknown>({
  successMessage,
  errorTitle,
  silent = false,
  onSuccess,
  onError,
  ...options
}: ApiMutationOptions<TData, TVariables, TContext>) {
  return useMutation<TData, ApiError, TVariables, TContext>({
    ...options,
    onSuccess: (...args) => {
      const [data, variables] = args;
      if (successMessage) {
        notify.success(
          typeof successMessage === 'function' ? successMessage(data, variables) : successMessage,
        );
      }
      return onSuccess?.(...args);
    },
    onError: (...args) => {
      const [error] = args;
      const handledByForm =
        error.kind === 'validation' && Object.keys(error.fieldErrors).length > 0;
      if (!silent && !handledByForm) notify.error(error, errorTitle);
      return onError?.(...args);
    },
  });
}
