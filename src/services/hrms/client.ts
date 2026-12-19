/**
 * HRMS backend HTTP helpers — ported from the production frontend (`frontend/src/api`).
 * Paths are `/v1/...` relative to the shared apiClient baseURL (`/api`).
 */
import { type AxiosRequestConfig, type AxiosResponse } from 'axios';

import { apiClient } from '@/services/api/apiClient';

export type ApiResponse<T> = {
  success: boolean;
  message?: string | null;
  data?: T | null;
  errors?: string[] | null;
  fieldErrors?: Record<string, string[]> | null;
};

export class HrmsApiError extends Error {
  readonly status: number;
  readonly body?: ApiResponse<unknown>;

  constructor(status: number, message: string, body?: ApiResponse<unknown>) {
    super(message);
    this.name = 'HrmsApiError';
    this.status = status;
    this.body = body;
  }
}

/** Alias for production API modules ported from `frontend/src/api`. */
export { HrmsApiError as ApiError };

/** Shared axios instance (auth + envelope unwrap already configured). */
export const http = apiClient;

function asEnvelope(data: unknown): ApiResponse<unknown> | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const record = data as Record<string, unknown>;
  if ('success' in record || 'Success' in record) {
    return {
      success: Boolean(record.success ?? record.Success),
      message: (record.message ?? record.Message) as string | null | undefined,
      data: (record.data ?? record.Data) as unknown,
      errors: (record.errors ?? record.Errors) as string[] | null | undefined,
      fieldErrors: (record.fieldErrors ?? record.FieldErrors) as
        | Record<string, string[]>
        | null
        | undefined,
    };
  }
  return undefined;
}

/**
 * apiClient already unwraps successful envelopes to `data`.
 * These helpers normalise both unwrapped values and rare raw envelopes.
 *
 * Domain DTOs that themselves include a `success` flag (e.g. formula test-run)
 * must not be treated as API envelopes — otherwise `data` is undefined and
 * callers crash on `result.success`.
 */
function isDomainSuccessDto(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false;
  const record = payload as Record<string, unknown>;
  // Real API envelopes carry nested `data`/`Data`. Domain DTOs (e.g. ProcessRecovery)
  // often include their own `success`/`message` plus result fields and must not be
  // re-unwrapped — that yields `data: undefined` and crashes callers on `res.message`.
  if ('data' in record || 'Data' in record) return false;
  return (
    'result' in record ||
    'steps' in record ||
    'depth' in record ||
    'passed' in record ||
    'isValid' in record ||
    'warnings' in record ||
    'employeesMapped' in record ||
    'EmployeesMapped' in record ||
    'profilesUpdated' in record ||
    'ProfilesUpdated' in record ||
    'totalEmiMapped' in record ||
    'TotalEmiMapped' in record ||
    'payrollPeriod' in record ||
    'PayrollPeriod' in record
  );
}

function coerceData<T>(payload: unknown): T {
  const envelope = asEnvelope(payload);
  if (envelope) {
    if ((envelope.data === undefined || envelope.data === null) && isDomainSuccessDto(payload)) {
      return payload as T;
    }
    if (envelope.success === false) {
      throw new HrmsApiError(400, envelope.message ?? 'Request failed', envelope);
    }
    return envelope.data as T;
  }
  return payload as T;
}

export async function apiGet<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await http.get<T>(toV1(path), config);
  return coerceData<T>(response.data);
}

export async function apiPost<T>(
  path: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await http.post<T>(toV1(path), data, config);
  return coerceData<T>(response.data);
}

export async function apiPostForm<T>(
  path: string,
  form: FormData,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await http.post<T>(toV1(path), form, {
    timeout: 45_000,
    ...config,
    headers: { ...(config?.headers ?? {}), 'Content-Type': 'multipart/form-data' },
  });
  return coerceData<T>(response.data);
}

export async function apiPut<T>(
  path: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await http.put<T>(toV1(path), data, config);
  return coerceData<T>(response.data);
}

export async function apiPatch<T>(
  path: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await http.patch<T>(toV1(path), data, config);
  return coerceData<T>(response.data);
}

export async function apiDelete(path: string, config?: AxiosRequestConfig): Promise<void> {
  await http.delete(toV1(path), config);
}

/** File download that uses the same `/v1` prefix as list/detail (baseURL is already `/api`). */
export async function apiDownload(path: string, fallbackName = 'download'): Promise<void> {
  let response: AxiosResponse<Blob>;
  try {
    response = await http.get<Blob>(toV1(path), { responseType: 'blob', timeout: 60_000 });
  } catch (error) {
    const data = (error as { response?: { status?: number; data?: Blob } }).response?.data;
    if (data instanceof Blob) {
      const text = await data.text();
      try {
        const body = JSON.parse(text) as { message?: string };
        throw new HrmsApiError(
          (error as { response?: { status?: number } }).response?.status ?? 400,
          body.message ?? 'Download failed.',
        );
      } catch (parseError) {
        if (parseError instanceof HrmsApiError) throw parseError;
      }
    }
    throw error;
  }

  const blob = response.data;
  if (blob.type.includes('json')) {
    const text = await blob.text();
    const body = JSON.parse(text) as { message?: string };
    throw new HrmsApiError(400, body.message || 'Unable to download file.');
  }

  const header = String(response.headers['content-disposition'] ?? '');
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  const name = decodeURIComponent((star && star[1]) || (plain && plain[1]) || fallbackName);
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}

/**
 * Normalize HRMS API paths to `/v1/...` (apiClient baseURL is already `/api`).
 * Accepts `/api/v1/...`, `/v1/...`, or bare module paths like `/global-payroll/...`.
 */
function toV1(path: string): string {
  if (path.startsWith('/api/v1')) return path.slice(4); // → /v1/...
  if (path.startsWith('/v1')) return path;
  if (path.startsWith('api/v1')) return `/${path.slice(4)}`;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `/v1${normalized}`;
}

export type { AxiosResponse };
