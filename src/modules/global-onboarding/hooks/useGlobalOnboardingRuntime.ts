import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { globalOnboardingRuntimeApi } from '../services/globalOnboarding.runtime.api';
import { gobAssignmentKeys } from './useCandidateAssignments';

export const gobRuntimeKeys = {
  all: ['global-onboarding', 'runtime'] as const,
  catalog: () => [...gobRuntimeKeys.all, 'reference-catalog'] as const,
  screeningConfig: () => [...gobRuntimeKeys.all, 'screening-config'] as const,
  workspace: (assignmentId: string) => [...gobRuntimeKeys.all, 'workspace', assignmentId] as const,
  checklist: (assignmentId: string) => [...gobRuntimeKeys.all, 'checklist', assignmentId] as const,
};

export function useGobScreeningConfig(enabled = true) {
  return useQuery({
    queryKey: gobRuntimeKeys.screeningConfig(),
    queryFn: globalOnboardingRuntimeApi.getScreeningConfig,
    enabled,
    staleTime: 120_000,
  });
}

export function useGobReferenceCatalog(enabled = true) {
  return useQuery({
    queryKey: gobRuntimeKeys.catalog(),
    queryFn: globalOnboardingRuntimeApi.getReferenceCatalog,
    enabled,
    staleTime: 60_000,
  });
}

export function useGobAssignmentWorkspace(assignmentId: string | null) {
  return useQuery({
    queryKey: gobRuntimeKeys.workspace(assignmentId ?? ''),
    queryFn: () => globalOnboardingRuntimeApi.getWorkspace(assignmentId!),
    enabled: Boolean(assignmentId),
    // Background credit-score heal runs after first paint; one quiet refetch picks it up.
    refetchInterval: (query) => (query.state.dataUpdateCount < 2 ? 2_500 : false),
  });
}

export function useGobReviewStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      action: 'Approve' | 'Reject' | 'RequestCorrection' | 'OverrideException' | 'CompleteInternal';
      remarks?: string;
      internalHrNotes?: string;
      overrideQuizPass?: boolean;
    }) => globalOnboardingRuntimeApi.reviewStage(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobReviewDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      docSubmissionId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      docSubmissionId: string;
      action: 'Approve' | 'Reject' | 'RequestCorrection';
      correctionRemarks?: string;
      internalHrNotes?: string;
    }) =>
      globalOnboardingRuntimeApi.reviewDocument(assignmentId, stageId, docSubmissionId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      taskId,
      status,
      evidenceNotes,
    }: {
      assignmentId: string;
      stageId: string;
      taskId: string;
      status: string;
      evidenceNotes?: string;
    }) =>
      globalOnboardingRuntimeApi.updateTask(assignmentId, stageId, taskId, {
        status,
        evidenceNotes,
      }),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobUpdateVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      checkId: string;
      status: string;
      scoreOrValue?: string;
      evidenceNotes?: string;
      riskLevel?: string;
      screeningSummary?: string;
    }) => globalOnboardingRuntimeApi.updateVerification(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobRequestCibilReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      remarks,
      resend,
    }: {
      assignmentId: string;
      stageId: string;
      remarks?: string;
      resend?: boolean;
    }) => globalOnboardingRuntimeApi.requestCibilReport(assignmentId, stageId, { remarks, resend }),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobSubmitCibilMdException() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      checkId: string;
      exceptionReason: string;
      approvalReference?: string;
      recruiterRemarks?: string;
      saveAsDraft?: boolean;
      approvalFile?: File | null;
    }) => globalOnboardingRuntimeApi.submitCibilMdException(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobVerifyCibilMdException() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      checkId: string;
      decision: string;
      reviewerRemarks?: string;
    }) => globalOnboardingRuntimeApi.verifyCibilMdException(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobQuizOverride() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      action: 'RetryGranted' | 'Approved';
      extraAttempts?: number;
      remarks?: string;
    }) => globalOnboardingRuntimeApi.applyQuizOverride(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobFinalApprove() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, reviewNotes }: { assignmentId: string; reviewNotes?: string }) =>
      globalOnboardingRuntimeApi.finalApprove(assignmentId, reviewNotes),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobUploadHrDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      documentCode: string;
      side?: string;
      notes?: string;
      file: File;
    }) => globalOnboardingRuntimeApi.uploadHrDocument(assignmentId, stageId, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobRunScreening() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      kind,
      ...payload
    }: {
      assignmentId: string;
      stageId: string;
      kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep';
      candidateNameOverride?: string;
      fatherNameOverride?: string;
      searchCategory?: 'court' | 'efir' | 'defaulter' | 'comprehensive';
      stateName?: string;
      districtName?: string;
      manualRiskLevel?: 'None' | 'Low' | 'Medium' | 'High';
      manualSummary?: string;
    }) => globalOnboardingRuntimeApi.runScreening(assignmentId, stageId, kind, payload),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobFetchScreening() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      stageId,
      kind,
      caseId,
    }: {
      assignmentId: string;
      stageId: string;
      kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep';
      caseId: string;
    }) => globalOnboardingRuntimeApi.fetchScreening(assignmentId, stageId, kind, caseId),
    onSuccess: (data) => {
      qc.setQueryData(gobRuntimeKeys.workspace(data.assignmentId), data);
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobConvertToEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      ...payload
    }: {
      assignmentId: string;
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
    }) => globalOnboardingRuntimeApi.convertToEmployee(assignmentId, payload),
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({ queryKey: gobRuntimeKeys.workspace(vars.assignmentId) });
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}
