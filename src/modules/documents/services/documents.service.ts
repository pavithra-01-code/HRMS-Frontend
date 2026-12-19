import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { DOCUMENT_ENDPOINTS } from '../constants/documents.constants';
import type {
  DocumentLibrary,
  Envelope,
  EnvelopeOverview,
  HrDocument,
  SignatureRequestPayload,
  UploadDocumentPayload,
} from '../types/documents.types';

export const documentsService = {
  library: () => apiClient.get<DocumentLibrary>(DOCUMENT_ENDPOINTS.library).then((r) => r.data),

  upload: (payload: UploadDocumentPayload) =>
    apiClient.post<HrDocument>(DOCUMENT_ENDPOINTS.library, payload).then((r) => r.data),

  envelopes: () =>
    apiClient.get<EnvelopeOverview>(DOCUMENT_ENDPOINTS.envelopes).then((r) => r.data),

  requestSignature: (payload: SignatureRequestPayload) =>
    apiClient.post<Envelope>(DOCUMENT_ENDPOINTS.envelopes, payload).then((r) => r.data),

  remind: (id: ID) => apiClient.post(DOCUMENT_ENDPOINTS.remind(id)).then(() => undefined),

  void: (id: ID) => apiClient.post(DOCUMENT_ENDPOINTS.void(id)).then(() => undefined),
};
