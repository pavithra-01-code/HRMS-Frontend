import { apiDelete, apiGet, apiPost, apiPut } from './client';
import type { Paged } from './timeMasters';

export type AttendanceRequestType =
  | 'Regularization'
  | 'WorkFromHome'
  | 'OnDuty'
  | 'HourlyPermission';

export type AttendanceRequestPolicyRow = {
  id: string;
  requestType: AttendanceRequestType;
  code: string;
  name: string;
  description?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isDefault: boolean;
  isActive: boolean;
  appliesToLabel: string;
  assignmentCount: number;
};

export type AttendanceRequestPolicyAssignment = {
  id: string;
  targetType: string;
  targetLabel: string;
  priority: number;
};

export type AttendanceRequestPolicyDetail = {
  id: string;
  requestType: AttendanceRequestType;
  code: string;
  name: string;
  description?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isDefault: boolean;
  isActive: boolean;
  rules: Record<string, unknown>;
  reminder: Record<string, unknown>;
  approval: Record<string, unknown>;
  assignments: AttendanceRequestPolicyAssignment[];
};

export type SaveAttendanceRequestPolicy = {
  requestType: AttendanceRequestType;
  code: string;
  name: string;
  description?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isDefault: boolean;
  isActive: boolean;
  rules?: Record<string, unknown>;
  reminder?: Record<string, unknown>;
  approval?: Record<string, unknown>;
};

export type EffectiveAttendanceRequestPolicy = {
  policyId?: string | null;
  requestType: string;
  policyCode: string;
  policyName: string;
  isActive: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  rules: Record<string, unknown>;
  reminder: Record<string, unknown>;
  approval: Record<string, unknown>;
  applicationDeadline?: string | null;
  guidanceMessage?: string | null;
};

const qs = (params: Record<string, string | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const attendanceRequestPoliciesApi = {
  list: (filters: { requestType?: string; status?: string; search?: string; pageSize?: string }) =>
    apiGet<Paged<AttendanceRequestPolicyRow>>(
      `/api/v1/time-masters/attendance-request-policies/filter${qs({
        requestType: filters.requestType,
        status: filters.status,
        search: filters.search,
        pageSize: filters.pageSize ?? '100',
      })}`,
    ),
  get: (id: string) => apiGet<AttendanceRequestPolicyDetail>(`/api/v1/time-masters/attendance-request-policies/${id}`),
  create: (body: SaveAttendanceRequestPolicy) =>
    apiPost<AttendanceRequestPolicyDetail>('/api/v1/time-masters/attendance-request-policies', body),
  update: (id: string, body: SaveAttendanceRequestPolicy) =>
    apiPut<AttendanceRequestPolicyDetail>(`/api/v1/time-masters/attendance-request-policies/${id}`, body),
  remove: (id: string) => apiDelete(`/api/v1/time-masters/attendance-request-policies/${id}`),
  duplicate: (id: string) =>
    apiPost<AttendanceRequestPolicyDetail>(`/api/v1/time-masters/attendance-request-policies/${id}/duplicate`, {}),
  addAssignment: (id: string, body: { targetType: string; targetKey?: string }) =>
    apiPost<AttendanceRequestPolicyAssignment>(
      `/api/v1/time-masters/attendance-request-policies/${id}/assignments`,
      body,
    ),
  deleteAssignment: (id: string) => apiDelete(`/api/v1/time-masters/attendance-request-policy-assignments/${id}`),
  effective: (requestType: string, asOf?: string) =>
    apiGet<EffectiveAttendanceRequestPolicy | null>(
      `/api/v1/me/attendance/effective-policy${qs({ requestType, asOf })}`,
    ),
};

export const attendanceRequestPolicyKeys = {
  all: ['attendance-request-policies'] as const,
  list: (filters: object) => ['attendance-request-policies', 'list', filters] as const,
  detail: (id: string) => ['attendance-request-policies', 'detail', id] as const,
};
