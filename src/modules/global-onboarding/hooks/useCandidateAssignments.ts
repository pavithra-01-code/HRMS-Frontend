import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { globalOnboardingAssignmentsApi } from '../services/globalOnboarding.assignments.api';
import type { GobAssignmentCandidateFilter } from '../types/assignment.types';

export const gobAssignmentKeys = {
  all: ['global-onboarding', 'assignments'] as const,
  candidates: (filter: GobAssignmentCandidateFilter) =>
    [...gobAssignmentKeys.all, 'candidates', filter] as const,
  counts: () => [...gobAssignmentKeys.all, 'counts'] as const,
  facets: () => [...gobAssignmentKeys.all, 'facets'] as const,
  eligiblePacks: (candidateId: number) =>
    [...gobAssignmentKeys.all, 'eligible-packs', candidateId] as const,
  detail: (assignmentId: string) => [...gobAssignmentKeys.all, 'detail', assignmentId] as const,
  audit: (assignmentId: string) => [...gobAssignmentKeys.all, 'audit', assignmentId] as const,
  tracker: (params: { status?: string; countryCode?: string; search?: string }) =>
    [...gobAssignmentKeys.all, 'tracker', params] as const,
};

export function useGobAssignmentCandidates(filter: GobAssignmentCandidateFilter) {
  return useQuery({
    queryKey: gobAssignmentKeys.candidates(filter),
    queryFn: () => globalOnboardingAssignmentsApi.listCandidates(filter),
  });
}

export function useGobAssignmentFacets() {
  return useQuery({
    queryKey: gobAssignmentKeys.facets(),
    queryFn: globalOnboardingAssignmentsApi.getFacets,
    staleTime: 60_000,
  });
}

export function useGobEligiblePacks(candidateId: number | null, enabled = true) {
  return useQuery({
    queryKey: gobAssignmentKeys.eligiblePacks(candidateId ?? 0),
    queryFn: () => globalOnboardingAssignmentsApi.getEligiblePacks(candidateId!),
    enabled: enabled && Boolean(candidateId),
  });
}

export function useGobAssignmentDetail(assignmentId: string | null, enabled = true) {
  return useQuery({
    queryKey: gobAssignmentKeys.detail(assignmentId ?? 'none'),
    queryFn: () => globalOnboardingAssignmentsApi.getDetail(assignmentId!),
    enabled: enabled && Boolean(assignmentId),
  });
}

export function useGobPreviewAssignment() {
  return useMutation({
    mutationFn: ({
      candidateId,
      configurationId,
    }: {
      candidateId: number;
      configurationId: string;
    }) => globalOnboardingAssignmentsApi.previewAssignment(candidateId, configurationId),
  });
}

export function useGobAssignPack() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: globalOnboardingAssignmentsApi.assignPack,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobDirectInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: globalOnboardingAssignmentsApi.directInvite,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobBulkValidate() {
  return useMutation({
    mutationFn: ({
      candidateIds,
      configurationId,
    }: {
      candidateIds: number[];
      configurationId: string;
    }) => globalOnboardingAssignmentsApi.bulkValidate(candidateIds, configurationId),
  });
}

export function useGobBulkAssign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: globalOnboardingAssignmentsApi.bulkAssign,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobReassignPack() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      assignmentId,
      newConfigurationId,
      reason,
      sendInvitation,
    }: {
      assignmentId: string;
      newConfigurationId: string;
      reason: string;
      sendInvitation?: boolean;
    }) =>
      globalOnboardingAssignmentsApi.reassign(assignmentId, {
        newConfigurationId,
        reason,
        sendInvitation,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobCancelAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, reason }: { assignmentId: string; reason: string }) =>
      globalOnboardingAssignmentsApi.cancel(assignmentId, reason),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobSendInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, isResend }: { assignmentId: string; isResend?: boolean }) =>
      globalOnboardingAssignmentsApi.sendInvitation(assignmentId, isResend),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobHoldAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, reason }: { assignmentId: string; reason: string }) =>
      globalOnboardingAssignmentsApi.hold(assignmentId, reason),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobResumeAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => globalOnboardingAssignmentsApi.resume(assignmentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobExtendInvitationExpiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, extraDays = 7 }: { assignmentId: string; extraDays?: number }) =>
      globalOnboardingAssignmentsApi.extendExpiry(assignmentId, extraDays),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: gobAssignmentKeys.all });
    },
  });
}

export function useGobOnboardingTracker(params: {
  status?: string;
  countryCode?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: gobAssignmentKeys.tracker(params),
    queryFn: () => globalOnboardingAssignmentsApi.getTracker(params),
  });
}
