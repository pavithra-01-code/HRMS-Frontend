import { apiGet, apiPost } from '@/services/hrms/client';

import type {
  BulkAssignResponse,
  BulkValidateResponse,
  GobAssignmentCandidateFilter,
  GobAssignmentCounts,
  GobAssignmentDetail,
  GobAssignmentFacets,
  GobAssignmentPreview,
  GobEligiblePack,
  GobInvitationResult,
  GobPagedCandidates,
  GobTrackerResponse,
} from '../types/assignment.types';
import type { GobAuditLog } from '../types/globalOnboarding.types';

const BASE = '/global-onboarding/assignments';

export const globalOnboardingAssignmentsApi = {
  listCandidates: (filter: GobAssignmentCandidateFilter = {}): Promise<GobPagedCandidates> => {
    const params: Record<string, string | number> = {};
    if (filter.tab) params.tab = filter.tab;
    if (filter.companyId) params.companyId = filter.companyId;
    if (filter.countryCode) params.countryCode = filter.countryCode;
    if (filter.legalEntity) params.legalEntity = filter.legalEntity;
    if (filter.department) params.department = filter.department;
    if (filter.jobRole) params.jobRole = filter.jobRole;
    if (filter.employeeType) params.employeeType = filter.employeeType;
    if (filter.location) params.location = filter.location;
    if (filter.packName) params.packName = filter.packName;
    if (filter.status) params.status = filter.status;
    if (filter.search) params.search = filter.search;
    if (filter.sortBy) params.sortBy = filter.sortBy;
    if (filter.sortDir) params.sortDir = filter.sortDir;
    if (filter.page) params.page = filter.page;
    if (filter.pageSize) params.pageSize = filter.pageSize;

    return apiGet<GobPagedCandidates>(`${BASE}/candidates`, { params });
  },

  getCounts: (): Promise<GobAssignmentCounts> => apiGet<GobAssignmentCounts>(`${BASE}/counts`),

  getFacets: (): Promise<GobAssignmentFacets> => apiGet<GobAssignmentFacets>(`${BASE}/facets`),

  getEligiblePacks: (candidateId: number): Promise<GobEligiblePack[]> =>
    apiGet<GobEligiblePack[]>(`${BASE}/candidates/${candidateId}/eligible-packs`),

  previewAssignment: (
    candidateId: number,
    configurationId: string,
  ): Promise<GobAssignmentPreview> =>
    apiPost<GobAssignmentPreview>(`${BASE}/preview`, { candidateId, configurationId }),

  assignPack: (payload: {
    candidateId: number;
    configurationId: string;
    effectiveFromDate?: string | null;
    sendInvitation?: boolean;
    notes?: string;
  }): Promise<GobAssignmentDetail> => apiPost<GobAssignmentDetail>(BASE, payload),

  directInvite: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    position?: string;
    department?: string;
    workLocation?: string;
    employeeType?: string;
    configurationId: string;
    effectiveFromDate?: string | null;
    sendInvitation?: boolean;
    notes?: string;
  }): Promise<GobAssignmentDetail> =>
    apiPost<GobAssignmentDetail>(`${BASE}/direct-invite`, payload, { timeout: 60_000 }),

  bulkValidate: (
    candidateIds: number[],
    configurationId: string,
  ): Promise<BulkValidateResponse> =>
    apiPost<BulkValidateResponse>(`${BASE}/bulk/validate`, { candidateIds, configurationId }),

  bulkAssign: (payload: {
    candidateIds: number[];
    configurationId: string;
    effectiveFromDate?: string | null;
    sendInvitation?: boolean;
  }): Promise<BulkAssignResponse> =>
    apiPost<BulkAssignResponse>(`${BASE}/bulk`, payload, { timeout: 90_000 }),

  getDetail: (assignmentId: string): Promise<GobAssignmentDetail> =>
    apiGet<GobAssignmentDetail>(`${BASE}/${assignmentId}`),

  reassign: (
    assignmentId: string,
    payload: { newConfigurationId: string; reason: string; sendInvitation?: boolean },
  ): Promise<GobAssignmentDetail> =>
    apiPost<GobAssignmentDetail>(`${BASE}/${assignmentId}/reassign`, payload),

  cancel: (assignmentId: string, reason: string): Promise<GobAssignmentDetail> =>
    apiPost<GobAssignmentDetail>(`${BASE}/${assignmentId}/cancel`, { reason }),

  hold: (assignmentId: string, reason: string): Promise<GobAssignmentDetail> =>
    apiPost<GobAssignmentDetail>(`${BASE}/${assignmentId}/hold`, { reason }),

  resume: (assignmentId: string): Promise<GobAssignmentDetail> =>
    apiPost<GobAssignmentDetail>(`${BASE}/${assignmentId}/resume`, {}),

  sendInvitation: (assignmentId: string, isResend = false): Promise<GobInvitationResult> =>
    apiPost<GobInvitationResult>(
      `${BASE}/${assignmentId}/${isResend ? 'resend-invitation' : 'invite'}`,
      {},
      { timeout: 60_000 },
    ),

  extendExpiry: (assignmentId: string, extraDays = 7): Promise<GobInvitationResult> =>
    apiPost<GobInvitationResult>(`${BASE}/${assignmentId}/extend-expiry`, { extraDays }),

  getAudit: (assignmentId: string): Promise<GobAuditLog[]> =>
    apiGet<GobAuditLog[]>(`${BASE}/${assignmentId}/audit`),

  getTracker: (params: {
    status?: string;
    countryCode?: string;
    search?: string;
  } = {}): Promise<GobTrackerResponse> => apiGet<GobTrackerResponse>(`${BASE}/tracker`, { params }),
};
