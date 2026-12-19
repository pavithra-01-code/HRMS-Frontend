import { isAxiosError, isCancel } from 'axios';

import type { ApiErrorBody, ApiErrorKind } from '@/types/api/api.types';

/** Backend envelope wrapper for error responses */
interface ApiResponseEnvelope {
  success: boolean;
  message?: string | null;
  data?: unknown;
  errors?: string[] | null;
  fieldErrors?: Record<string, string[]> | null;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;
  /** Field name → first error message, ready for React Hook Form's setError. */
  readonly fieldErrors: Record<string, string>;

  constructor(init: {
    kind: ApiErrorKind;
    message: string;
    status?: number;
    code?: string;
    requestId?: string;
    fieldErrors?: Record<string, string>;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.kind = init.kind;
    this.status = init.status;
    this.code = init.code;
    this.requestId = init.requestId;
    this.fieldErrors = init.fieldErrors ?? {};
  }
}

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'Unable to reach the server. Check your connection and try again.',
  timeout: 'The server took too long to respond. Please try again.',
  unauthorized: 'Your session has expired. Please sign in again.',
  forbidden: 'You do not have permission to perform this action.',
  'not-found': 'The requested resource was not found.',
  validation: 'Some fields are invalid. Please review and try again.',
  conflict: 'This record was changed by someone else. Refresh and try again.',
  server: 'Something went wrong on our side. Please try again later.',
  unknown: 'An unexpected error occurred.',
};

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'server';
  return 'unknown';
}

function normaliseFieldErrors(raw: ApiErrorBody['fieldErrors'] | Record<string, string[]> | null | undefined): Record<string, string> {
  if (!raw) return {};
  return Object.fromEntries(
    Object.entries(raw).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? (messages[0] ?? '') : messages,
    ]),
  );
}

/** Converts anything thrown by an API call into a typed ApiError. */
export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isCancel(error)) {
    return new ApiError({ kind: 'unknown', message: 'Request cancelled', code: 'CANCELLED' });
  }

  if (isAxiosError<ApiResponseEnvelope | ApiErrorBody>(error)) {
    if (!error.response) {
      const kind: ApiErrorKind =
        error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' ? 'timeout' : 'network';
      return new ApiError({ kind, message: DEFAULT_MESSAGES[kind], code: error.code });
    }

    const { status, data } = error.response;
    const kind = kindFromStatus(status);
    
    // Handle backend's ApiResponse envelope format
    if (data && typeof data === 'object' && 'success' in data) {
      const envelope = data as ApiResponseEnvelope;
      return new ApiError({
        kind,
        status,
        message: envelope.message ?? DEFAULT_MESSAGES[kind],
        fieldErrors: normaliseFieldErrors(envelope.fieldErrors),
      });
    }
    
    // Handle standard error body
    const errorBody = data as ApiErrorBody;
    return new ApiError({
      kind,
      status,
      message: errorBody?.message ?? DEFAULT_MESSAGES[kind],
      code: errorBody?.code,
      requestId: errorBody?.requestId,
      fieldErrors: normaliseFieldErrors(errorBody?.fieldErrors),
    });
  }

  return new ApiError({
    kind: 'unknown',
    message: error instanceof Error ? error.message : DEFAULT_MESSAGES.unknown,
  });
}

export function isRequestCancelled(error: unknown): boolean {
  if (isCancel(error)) return true;
  return error instanceof ApiError && error.code === 'CANCELLED';
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}
