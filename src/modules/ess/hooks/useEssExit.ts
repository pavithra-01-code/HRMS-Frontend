import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { growthApi, workspaceKeys } from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';

export function useEssExitContext() {
  return useQuery({
    queryKey: workspaceKeys.exit,
    queryFn: growthApi.exitContext,
  });
}

export function useEssExitCase(enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.exit, 'case'] as const,
    queryFn: growthApi.exitCase,
    enabled,
  });
}

export function useEssSaveExitDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => growthApi.saveExitDraft(body),
    onSuccess: async () => {
      notify.success('Draft saved');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not save draft'),
  });
}

export function useEssSubmitExit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => growthApi.submitExit(body),
    onSuccess: async () => {
      notify.success('Resignation submitted to your manager');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not submit resignation'),
  });
}

export function useEssSubmitHandover() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => growthApi.submitHandover(body),
    onSuccess: async () => {
      notify.success('Handover plan submitted');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not submit handover'),
  });
}

export function useEssExitAttachments(enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.exit, 'attachments'] as const,
    queryFn: growthApi.exitAttachments,
    enabled,
  });
}

export function useEssUploadExitAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => growthApi.uploadExitAttachment(file),
    onSuccess: async () => {
      notify.success('Attachment uploaded');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not upload attachment'),
  });
}

export function useEssDeleteExitAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) => growthApi.deleteExitAttachment(documentId),
    onSuccess: async () => {
      notify.success('Attachment removed');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
    },
    onError: (error) => notify.error(error, 'Could not remove attachment'),
  });
}

export function useEssPolicy() {
  return useQuery({
    queryKey: workspaceKeys.policy,
    queryFn: growthApi.policy,
  });
}
