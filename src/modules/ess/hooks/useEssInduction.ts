import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { inductionApi, inductionKeys } from '@/services/hrms/induction';
import { notify } from '@/services/notification/toast.service';

export function useEssInduction() {
  return useQuery({
    queryKey: inductionKeys.all,
    queryFn: inductionApi.get,
  });
}

export function useEssUpdateInductionItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      remarks,
      file,
    }: {
      id: string;
      status: string;
      remarks: string;
      file?: File | null;
    }) => inductionApi.updateStatus(id, status, remarks, file),
    onSuccess: async () => {
      notify.success('Induction task updated');
      await queryClient.invalidateQueries({ queryKey: inductionKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not update task'),
  });
}
