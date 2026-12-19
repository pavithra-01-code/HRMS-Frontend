import axios, { type AxiosResponse } from 'axios';

import { API_CONFIG } from '@/config/api.config';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Set on auth endpoints so a 401 does not trigger a token refresh loop. */
    skipAuthRefresh?: boolean;
    /** Internal: marks a request already replayed after a refresh. */
    _retried?: boolean;
  }
}

/** Backend envelope wrapper for all API responses */
export interface ApiResponse<T> {
  success: boolean;
  message?: string | null;
  data?: T | null;
  errors?: string[] | null;
  fieldErrors?: Record<string, string[]> | null;
}

/** The single Axios instance. Interceptors are attached once at bootstrap (apiInterceptor.ts). */
export const apiClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeoutMs,
  withCredentials: API_CONFIG.withCredentials,
  headers: { 
    Accept: 'application/json',
    'Content-Type': 'application/json'
  },
});

/** Unwraps the backend's ApiResponse<T> envelope and returns the data */
function unwrapEnvelope<T>(response: AxiosResponse<ApiResponse<T>>): AxiosResponse<T> {
  // Binary downloads must bypass envelope unwrap — Blob is an object and `'success' in blob`
  // is false, but some adapters/polyfills still break if we treat the payload as JSON.
  if (response.config?.responseType === 'blob' || response.data instanceof Blob) {
    return response as AxiosResponse<T>;
  }

  const envelope = response.data;
  
  // If not an envelope, return as-is (for non-API routes like candidate portal)
  if (!envelope || typeof envelope !== 'object' || !('success' in envelope)) {
    return response as AxiosResponse<T>;
  }
  
  // Check for success = false and throw
  if (envelope.success === false) {
    throw {
      ...response,
      data: envelope,
      status: response.status,
    };
  }
  
  // Return unwrapped data
  return {
    ...response,
    data: envelope.data as T,
  };
}

/** Response interceptor to unwrap ApiResponse<T> envelope */
apiClient.interceptors.response.use(
  (response) => unwrapEnvelope(response),
  (error) => Promise.reject(error)
);
