import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { customizationKeys, customizationQueries } from '../queries/customization.queries';
import { workflowsService } from '../services/customization.service';
import type { Workflow, WorkflowStep } from '../types/workflows.types';

export function useWorkflows() {
  return useQuery(customizationQueries.workflows());
}

function useInvalidateWorkflows() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: customizationKeys.workflows() });
}

interface SaveWorkflowVariables {
  workflow: Workflow;
  steps: WorkflowStep[];
}

export function useSaveWorkflowDraft() {
  const invalidate = useInvalidateWorkflows();
  return useApiMutation<Workflow, SaveWorkflowVariables>({
    mutationFn: ({ workflow, steps }) => workflowsService.saveDraft(workflow.id, { steps }),
    successMessage: (workflow) => `Draft of ${workflow.name} saved`,
    errorTitle: 'Could not save the draft',
    onSuccess: invalidate,
  });
}

export function usePublishWorkflow() {
  const invalidate = useInvalidateWorkflows();
  return useApiMutation<Workflow, SaveWorkflowVariables>({
    mutationFn: ({ workflow, steps }) => workflowsService.publish(workflow.id, { steps }),
    successMessage: (workflow) =>
      `${workflow.name} v${workflow.version} is live; requests in progress finish on their version`,
    errorTitle: 'Could not publish the workflow',
    onSuccess: invalidate,
  });
}
