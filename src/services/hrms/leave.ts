import { apiGet, apiPost } from './client';

export type LeaveTypeBalance = {
  id: string;
  code: string;
  name: string;
  entitledDays: number;
  carriedForwardDays: number;
  usedDays: number;
  availableDays: number;
};

export type UpcomingItem = {
  kind: string;
  title: string;
  startDate: string;
  endDate?: string | null;
  isOptional: boolean;
  status?: string | null;
};

export type LeaveSummary = {
  hasEmployeeProfile: boolean;
  bookedDays: number;
  pendingDays: number;
  leaveTypes: LeaveTypeBalance[];
  upcoming: UpcomingItem[];
};

export type LeaveTypeOption = {
  id: string;
  code: string;
  name: string;
  requiresCertificate: boolean;
  isOptionalHoliday: boolean;
  isDescriptionMandatory?: boolean;
  advanceNoticeValue?: number | null;
  lateSubmissionGraceDays?: number | null;
};

export type LeaveColleague = { id: string; name: string };

export type LeaveLookups = {
  employeeName: string;
  leaveTypes: LeaveTypeOption[];
  optionalHolidays: string[];
  colleagues: LeaveColleague[];
};

export type LeaveRequest = {
  id: string;
  leaveTypeId: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  handoverTo?: string | null;
  handoverStatus?: string | null;
  status: string;
  submitted: string;
  reason: string;
  isHalfDay: boolean;
  halfDaySession?: string | null;
  medicalCertificateUrl?: string | null;
};

export type SaveLeaveRequest = {
  id?: string | null;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  halfDaySession?: string | null;
  reason: string;
  handoverToEmployeeId?: string | null;
  medicalCertificateUrl?: string | null;
  medicalCertificateName?: string | null;
};

const root = "/api/v1/me/leave";

export const leaveApi = {
  summary: (year: number) => apiGet<LeaveSummary>(`${root}/summary`, { params: { year } }),
  requests: (year: number) => apiGet<LeaveRequest[]>(`${root}/requests`, { params: { year } }),
  lookups: () => apiGet<LeaveLookups>(`${root}/lookups`),
  save: (dto: SaveLeaveRequest) => apiPost<LeaveRequest>(`${root}/requests`, dto),
  cancel: (id: string) => apiPost<LeaveRequest>(`${root}/requests/${id}/cancel`, {})
};

export const leaveKeys = {
  all: ["my-leave"] as const,
  summary: (year: number) => ["my-leave", "summary", year] as const,
  requests: (year: number) => ["my-leave", "requests", year] as const,
  lookups: ["my-leave", "lookups"] as const
};
