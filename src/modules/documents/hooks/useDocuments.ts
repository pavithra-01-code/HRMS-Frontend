import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { documentKeys, documentQueries } from '../queries/documents.queries';
import { documentsService } from '../services/documents.service';
import type {
  Envelope,
  HrDocument,
  SignatureRequestPayload,
  UploadDocumentPayload,
} from '../types/documents.types';

export function useDocumentLibrary() {
  return useQuery(documentQueries.library());
}

export function useEnvelopes() {
  return useQuery(documentQueries.envelopes());
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useApiMutation<HrDocument, UploadDocumentPayload>({
    mutationFn: documentsService.upload,
    successMessage: (document) => `${document.name} uploaded`,
    errorTitle: 'Could not upload the document',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentKeys.library() }),
  });
}

export function useRequestSignature() {
  const queryClient = useQueryClient();
  return useApiMutation<Envelope, SignatureRequestPayload>({
    mutationFn: documentsService.requestSignature,
    successMessage: (envelope) => `${envelope.title} sent for signature`,
    errorTitle: 'Could not send for signature',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentKeys.envelopes() }),
  });
}

export function useRemindSigners() {
  return useApiMutation<undefined, Envelope>({
    mutationFn: (envelope) => documentsService.remind(envelope.id),
    successMessage: (_, envelope) => `Reminder sent for ${envelope.title}`,
    errorTitle: 'Could not send the reminder',
  });
}

export function useVoidEnvelope() {
  const queryClient = useQueryClient();
  return useApiMutation<undefined, Envelope>({
    mutationFn: (envelope) => documentsService.void(envelope.id),
    successMessage: (_, envelope) => `${envelope.title} voided`,
    errorTitle: 'Could not void the request',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentKeys.envelopes() }),
  });
}
