import axios from 'axios';

import { API_CONFIG } from '@/config/api.config';
import { apiClient } from '@/services/api/apiClient';

import type {
  GobFinalChecklist,
  GobHrAssignmentWorkspace,
  GobPortalDocumentSubmission,
  GobPortalSession,
  GobPortalStageDetail,
  GobPortalStageValidation,
  GobReferenceCatalog,
  GobScreeningConfig,
  HrConvertGobCandidateResult,
  SubmitGobQuizAttemptResponse,
} from '../types/runtime.types';

interface ApiEnvelope<T> {
  success?: boolean;
  data: T;
  message?: string;
}

function unwrap<T>(payload: ApiEnvelope<T> | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

function extractApiError(err: unknown): Error {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: string[]; error?: { message?: string } }
      | undefined;
    const fromErrors =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors.filter((e) => typeof e === 'string' && e.trim().length > 0).join(' ')
        : undefined;
    const msg =
      data?.message ??
      data?.error?.message ??
      fromErrors ??
      err.message;
    return new Error(msg || 'Request failed.');
  }
  return err instanceof Error ? err : new Error('Request failed.');
}

// Isolated unauthenticated axios client for Candidate Portal token calls.
// Remote UAT SQL round-trips for draft/submit commonly take 15–40s, so keep
// headroom above Axios' default 30s to avoid false "timeout of 30000ms exceeded".
const portalHttp = axios.create({
  baseURL: API_CONFIG.baseURL || '/api',
  // Remote UAT SQL can be slow; keep headroom above common 60–90s hangs.
  timeout: 120_000,
});

const RUNTIME_BASE = '/v1/global-onboarding/runtime';

export const globalOnboardingRuntimeApi = {
  async getReferenceCatalog(): Promise<GobReferenceCatalog> {
    const res = await apiClient.get<ApiEnvelope<GobReferenceCatalog>>(
      `${RUNTIME_BASE}/reference-catalog`,
    );
    return unwrap(res.data);
  },

  async getWorkspace(assignmentId: string): Promise<GobHrAssignmentWorkspace> {
    // Workspace can include credit-report heal + large stage payloads; avoid default 30s abort
    // (client cancel → TaskCanceledException on the API while EF is still reading).
    const res = await apiClient.get<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/workspace`,
      { timeout: 120_000 },
    );
    return unwrap(res.data);
  },

  async reviewStage(
    assignmentId: string,
    stageId: string,
    payload: {
      action: 'Approve' | 'Reject' | 'RequestCorrection' | 'OverrideException' | 'CompleteInternal';
      remarks?: string;
      internalHrNotes?: string;
      overrideQuizPass?: boolean;
    },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/review`,
      payload,
    );
    return unwrap(res.data);
  },

  async reviewDocument(
    assignmentId: string,
    stageId: string,
    docSubmissionId: string,
    payload: {
      action: 'Approve' | 'Reject' | 'RequestCorrection';
      correctionRemarks?: string;
      internalHrNotes?: string;
    },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/documents/${docSubmissionId}/review`,
      payload,
    );
    return unwrap(res.data);
  },

  async downloadDocumentForHr(
    assignmentId: string,
    stageId: string,
    docSubmissionId: string,
  ): Promise<Blob> {
    const res = await apiClient.get(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/documents/${docSubmissionId}/download`,
      { responseType: 'blob' },
    );
    return res.data as Blob;
  },

  async downloadPhotoForHr(assignmentId: string, stageId: string): Promise<Blob> {
    const res = await apiClient.get(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/photo`,
      { responseType: 'blob' },
    );
    return res.data as Blob;
  },

  async uploadHrDocument(
    assignmentId: string,
    stageId: string,
    payload: { documentCode: string; side?: string; notes?: string; file: File },
  ): Promise<GobHrAssignmentWorkspace> {
    const fd = new FormData();
    fd.append('documentCode', payload.documentCode);
    if (payload.side) fd.append('side', payload.side);
    if (payload.notes) fd.append('notes', payload.notes);
    fd.append('file', payload.file);
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/documents`,
      fd,
      // Let the browser set multipart boundary (do not force application/json).
      { headers: { 'Content-Type': undefined } },
    );
    return unwrap(res.data);
  },

  async getScreeningConfig(): Promise<GobScreeningConfig> {
    const res = await apiClient.get<ApiEnvelope<GobScreeningConfig>>(
      `${RUNTIME_BASE}/screenings/config`,
    );
    return unwrap(res.data);
  },

  async runScreening(
    assignmentId: string,
    stageId: string,
    kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep',
    payload: {
      candidateNameOverride?: string;
      fatherNameOverride?: string;
      searchCategory?: 'court' | 'efir' | 'defaulter' | 'comprehensive';
      stateName?: string;
      districtName?: string;
      manualRiskLevel?: 'None' | 'Low' | 'Medium' | 'High';
      manualSummary?: string;
    },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/screenings/${kind}`,
      payload,
    );
    return unwrap(res.data);
  },

  async fetchScreening(
    assignmentId: string,
    stageId: string,
    kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep',
    caseId: string,
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/screenings/${kind}/fetch`,
      null,
      { params: { caseId } },
    );
    return unwrap(res.data);
  },

  async updateTask(
    assignmentId: string,
    stageId: string,
    taskId: string,
    payload: { status: string; evidenceNotes?: string },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/tasks/${taskId}`,
      payload,
    );
    return unwrap(res.data);
  },

  async updateVerification(
    assignmentId: string,
    stageId: string,
    payload: {
      checkId: string;
      status: string;
      scoreOrValue?: string;
      evidenceNotes?: string;
    },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/verification`,
      payload,
    );
    return unwrap(res.data);
  },

  async requestCibilReport(
    assignmentId: string,
    stageId: string,
    payload: { remarks?: string; resend?: boolean } = {},
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/cibil/request-report`,
      payload,
    );
    return unwrap(res.data);
  },

  async submitCibilMdException(
    assignmentId: string,
    stageId: string,
    payload: {
      checkId: string;
      exceptionReason: string;
      approvalReference?: string;
      recruiterRemarks?: string;
      saveAsDraft?: boolean;
      approvalFile?: File | null;
    },
  ): Promise<GobHrAssignmentWorkspace> {
    const form = new FormData();
    form.append('checkId', payload.checkId);
    form.append('exceptionReason', payload.exceptionReason);
    if (payload.approvalReference) form.append('approvalReference', payload.approvalReference);
    if (payload.recruiterRemarks) form.append('recruiterRemarks', payload.recruiterRemarks);
    form.append('saveAsDraft', String(Boolean(payload.saveAsDraft)));
    if (payload.approvalFile) form.append('approvalFile', payload.approvalFile);
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/cibil/md-exception`,
      form,
      // Let the browser set multipart boundary (do not force application/json).
      { headers: { 'Content-Type': undefined } },
    );
    return unwrap(res.data);
  },

  async verifyCibilMdException(
    assignmentId: string,
    stageId: string,
    payload: { checkId: string; decision: string; reviewerRemarks?: string },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/cibil/md-exception/verify`,
      payload,
    );
    return unwrap(res.data);
  },

  async getFinalChecklist(assignmentId: string): Promise<GobFinalChecklist> {
    const res = await apiClient.get<ApiEnvelope<GobFinalChecklist>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/final-checklist`,
    );
    return unwrap(res.data);
  },

  async finalApprove(
    assignmentId: string,
    reviewNotes?: string,
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/final-approve`,
      { reviewNotes },
    );
    return unwrap(res.data);
  },

  async applyQuizOverride(
    assignmentId: string,
    stageId: string,
    payload: { action: 'RetryGranted' | 'Approved'; extraAttempts?: number; remarks?: string },
  ): Promise<GobHrAssignmentWorkspace> {
    const res = await apiClient.post<ApiEnvelope<GobHrAssignmentWorkspace>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/stages/${stageId}/quiz-override`,
      payload,
    );
    return unwrap(res.data);
  },

  async downloadHrPack(assignmentId: string): Promise<Blob> {
    const res = await apiClient.get(
      `${RUNTIME_BASE}/assignments/${assignmentId}/hr-pack`,
      { responseType: 'blob' },
    );
    return res.data as Blob;
  },

  async convertToEmployee(
    assignmentId: string,
    payload: {
      organizationId: string;
      departmentId: string;
      designationId: string;
      shiftId: string;
      joinDate: string;
      workEmail?: string;
      employeeCode?: string;
      reportingManagerId?: string;
      branchId?: string;
      createLogin?: boolean;
      sendCredentialsEmail?: boolean;
    },
  ): Promise<HrConvertGobCandidateResult> {
    const res = await apiClient.post<ApiEnvelope<HrConvertGobCandidateResult>>(
      `${RUNTIME_BASE}/assignments/${assignmentId}/convert-to-employee`,
      payload,
    );
    return unwrap(res.data);
  },
};

export const globalOnboardingPortalApi = {
  async getSession(token: string): Promise<GobPortalSession> {
    try {
      const res = await portalHttp.get<ApiEnvelope<GobPortalSession>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/session`,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async getStageDetail(token: string, stageId: string): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.get<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}`,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async saveDraft(
    token: string,
    stageId: string,
    formData: Record<string, unknown>,
    candidateNotes?: string,
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.put<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/draft`,
        { formData, candidateNotes },
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async validateStage(token: string, stageId: string): Promise<GobPortalStageValidation> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageValidation>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/validate`,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async uploadDocument(
    token: string,
    stageId: string,
    params: {
      documentCode: string;
      side?: string;
      file: File;
      documentNumber?: string;
      issueDate?: string;
      expiryDate?: string;
    },
  ): Promise<GobPortalDocumentSubmission> {
    try {
      const fd = new FormData();
      fd.append('documentCode', params.documentCode);
      fd.append('side', params.side ?? 'Single');
      fd.append('file', params.file);
      if (params.documentNumber) fd.append('documentNumber', params.documentNumber);
      if (params.issueDate) fd.append('issueDate', params.issueDate);
      if (params.expiryDate) fd.append('expiryDate', params.expiryDate);
      const res = await portalHttp.post<ApiEnvelope<GobPortalDocumentSubmission>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/documents`,
        fd,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async downloadDocument(
    token: string,
    stageId: string,
    docSubmissionId: string,
  ): Promise<Blob> {
    try {
      const res = await portalHttp.get(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/documents/${docSubmissionId}/download`,
        { responseType: 'blob' },
      );
      return res.data as Blob;
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async deleteDocument(
    token: string,
    stageId: string,
    docSubmissionId: string,
  ): Promise<void> {
    try {
      await portalHttp.delete(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/documents/${docSubmissionId}`,
      );
    } catch (e) {
      throw extractApiError(e);
    }
  },

  getPhotoDownloadUrl(token: string, stageId: string): string {
    const base = (API_CONFIG.baseURL || '/api').replace(/\/$/, '');
    return `${base}/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/photo/download`;
  },

  async downloadPhoto(token: string, stageId: string): Promise<Blob> {
    try {
      const res = await portalHttp.get(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/photo/download`,
        { responseType: 'blob' },
      );
      return res.data as Blob;
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async recordPolicyRead(
    token: string,
    stageId: string,
    payload: { policyId: string; readSeconds: number; readCompleted: boolean },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/policies/read`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async acknowledgePolicy(
    token: string,
    stageId: string,
    payload: { policyId: string; acceptedName: string },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/policies/acknowledge`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async recordVideoProgress(
    token: string,
    stageId: string,
    payload: { videoId: string; watchedSeconds: number; watchPercent: number },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/videos/progress`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async submitQuizAttempt(
    token: string,
    stageId: string,
    answers: Record<string, number>,
  ): Promise<SubmitGobQuizAttemptResponse> {
    try {
      const res = await portalHttp.post<ApiEnvelope<SubmitGobQuizAttemptResponse>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/quiz/attempt`,
        { answers },
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async uploadPhoto(token: string, stageId: string, file: File): Promise<GobPortalStageDetail> {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/photo`,
        fd,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async submitESign(
    token: string,
    stageId: string,
    payload: { signerName: string; consentConfirmed: boolean; signatureData?: string },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/esign`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async submitAcknowledgement(
    token: string,
    stageId: string,
    payload: { typedName?: string; checkboxConfirmed: boolean; checkedItems?: string[] },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/acknowledge`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async recordVerificationConsent(
    token: string,
    stageId: string,
    consentGiven: boolean,
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/verification-consent`,
        { consentGiven },
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async completeTask(
    token: string,
    stageId: string,
    taskId: string,
    evidenceNotes?: string,
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/tasks/${taskId}`,
        { evidenceNotes },
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async completeCustomActivity(
    token: string,
    stageId: string,
    payload: { confirmed: boolean; notes?: string },
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/custom-activity`,
        payload,
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async submitStage(
    token: string,
    stageId: string,
    formData?: Record<string, unknown>,
    candidateNotes?: string,
  ): Promise<GobPortalStageDetail> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalStageDetail>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/stages/${stageId}/submit`,
        { formData, candidateNotes },
      );
      return unwrap(res.data);
    } catch (e) {
      throw extractApiError(e);
    }
  },

  async finalSubmit(
    token: string,
    payload: { declarationAcceptedName?: string; declarationConfirmed: boolean },
  ): Promise<GobPortalSession> {
    try {
      const res = await portalHttp.post<ApiEnvelope<GobPortalSession>>(
        `/v1/global-onboarding/portal/${encodeURIComponent(token)}/final-submit`,
        payload,
        { timeout: 120_000 },
      );
      return unwrap(res.data);
    } catch (e) {
      if (axios.isAxiosError(e) && (e.code === 'ECONNABORTED' || e.message?.toLowerCase().includes('timeout'))) {
        throw new Error(
          'Final submission timed out waiting for the server. Please wait a moment and try again.',
        );
      }
      throw extractApiError(e);
    }
  },
};
