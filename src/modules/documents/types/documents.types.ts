import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  DocumentCategory,
  EnvelopeStatus,
  FileKind,
  SignerStatus,
} from '../constants/documents.constants';

export interface HrDocument {
  id: ID;
  name: string;
  kind: FileKind;
  sizeBytes: number;
  category: DocumentCategory;
  /** The employee the document belongs to; absent for company-wide documents. */
  owner?: EmployeeRef;
  uploadedBy: string;
  /** ISO timestamp. */
  uploadedAt: string;
  /** yyyy-MM-dd */
  expiresOn?: string;
  /** Link to the stored file, when the server provides one. */
  url?: string;
}

export interface DocumentLibrary {
  documents: HrDocument[];
}

export interface UploadDocumentPayload {
  name: string;
  sizeBytes: number;
  category: DocumentCategory;
  ownerId?: ID;
  expiresOn?: string;
}

export interface Signer {
  id: ID;
  fullName: string;
  avatarUrl?: string;
  /** e.g. "Employee", "HR Admin". */
  role: string;
  status: SignerStatus;
  /** ISO timestamp of the signer's last action. */
  actedAt?: string;
}

export interface EnvelopeEvent {
  at: string;
  label: string;
}

export interface Envelope {
  id: ID;
  title: string;
  documentName: string;
  sentBy: string;
  sentAt: string;
  /** yyyy-MM-dd */
  dueOn: string;
  status: EnvelopeStatus;
  /** In signing order. */
  signers: Signer[];
  events: EnvelopeEvent[];
}

export interface EnvelopeOverview {
  envelopes: Envelope[];
  signedThisMonth: number;
}

export interface SignatureRequestPayload {
  documentId: ID;
  signerId: ID;
  hrCountersign: boolean;
  dueOn: string;
  message?: string;
}
