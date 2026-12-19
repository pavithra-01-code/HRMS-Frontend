import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import {
  OFFER_ACTION_META,
  PIPELINE_STAGE_META,
  type OfferAction,
  type PipelineStage,
} from '../constants/recruitment.constants';
import { recruitmentKeys, recruitmentQueries } from '../queries/recruitment.queries';
import { recruitmentService } from '../services/recruitment.service';
import type {
  Candidate,
  CandidatePayload,
  Offer,
  OfferPayload,
  Pipeline,
} from '../types/recruitment.types';

export function usePipeline() {
  return useQuery(recruitmentQueries.pipeline());
}

export function useOffers() {
  return useQuery(recruitmentQueries.offers());
}

export function useAddCandidate() {
  const queryClient = useQueryClient();
  return useApiMutation<Candidate, CandidatePayload>({
    mutationFn: recruitmentService.addCandidate,
    successMessage: (candidate) => `${candidate.fullName} added to the pipeline`,
    errorTitle: 'Could not add the candidate',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recruitmentKeys.pipeline() }),
  });
}

interface MoveVariables {
  candidate: Candidate;
  stage: PipelineStage;
}

/** Moves the card at once and rolls back if the server refuses. */
export function useMoveCandidate() {
  const queryClient = useQueryClient();
  const key = recruitmentKeys.pipeline();
  return useApiMutation<Candidate, MoveVariables, { previous?: Pipeline }>({
    mutationFn: ({ candidate, stage }) => recruitmentService.moveCandidate(candidate.id, { stage }),
    successMessage: (_, { candidate, stage }) =>
      `${candidate.fullName} moved to ${PIPELINE_STAGE_META[stage].label}`,
    errorTitle: 'Could not move the candidate',
    onMutate: async ({ candidate, stage }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Pipeline>(key);
      queryClient.setQueryData<Pipeline>(
        key,
        (pipeline) =>
          pipeline && {
            ...pipeline,
            candidates: pipeline.candidates.map((item) =>
              item.id === candidate.id
                ? { ...item, stage, stageChangedAt: new Date().toISOString() }
                : item,
            ),
          },
      );
      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useRejectCandidate() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, { candidate: Candidate; reason: string }>({
    mutationFn: ({ candidate, reason }) =>
      recruitmentService.rejectCandidate(candidate.id, { reason }),
    successMessage: (_, { candidate }) => `${candidate.fullName} rejected`,
    errorTitle: 'Could not reject the candidate',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recruitmentKeys.pipeline() }),
  });
}

export function useCreateOffer() {
  const queryClient = useQueryClient();
  return useApiMutation<Offer, OfferPayload>({
    mutationFn: recruitmentService.createOffer,
    successMessage: (offer) => `Offer for ${offer.candidate.fullName} sent for approval`,
    errorTitle: 'Could not create the offer',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recruitmentKeys.offers() }),
  });
}

export function useOfferAction() {
  const queryClient = useQueryClient();
  return useApiMutation<Offer, { offer: Offer; action: OfferAction }>({
    mutationFn: ({ offer, action }) => recruitmentService.offerAction(offer.id, { action }),
    successMessage: (offer, { action }) =>
      `${OFFER_ACTION_META[action].label} · ${offer.candidate.fullName}`,
    errorTitle: 'Could not update the offer',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recruitmentKeys.all }),
  });
}
