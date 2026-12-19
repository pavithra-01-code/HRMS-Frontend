import { toast } from 'sonner';

import { getErrorMessage } from '../api/apiErrorHandler';

/** Single entry point for toasts so wording, duration and error mapping stay consistent. */
export const notify = {
  success: (message: string, description?: string) => toast.success(message, { description }),
  info: (message: string, description?: string) => toast.info(message, { description }),
  warning: (message: string, description?: string) => toast.warning(message, { description }),
  error: (error: unknown, fallbackTitle = 'Something went wrong') =>
    toast.error(
      fallbackTitle,
      // Callers often pass an already-resolved message string; don't re-normalize it into "unexpected".
      { description: typeof error === 'string' ? error : getErrorMessage(error) },
    ),
  promise: <T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error?: string },
  ) =>
    toast.promise(promise, {
      loading: messages.loading,
      success: messages.success,
      error: (error: unknown) => messages.error ?? getErrorMessage(error),
    }),
};
