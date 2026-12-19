import {
  BadgeCheck,
  FileBadge,
  FileImage,
  FileSignature,
  FileSpreadsheet,
  FileText,
  IdCard,
  Landmark,
  Mail,
  ScrollText,
  type LucideIcon,
} from 'lucide-react';

import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID } from '@/types/common/common.types';

export const DOCUMENT_ENDPOINTS = {
  library: '/documents',
  envelopes: '/documents/envelopes',
  remind: (id: ID) => `/documents/envelopes/${id}/remind`,
  void: (id: ID) => `/documents/envelopes/${id}/void`,
} as const;

export const DOCUMENT_ROUTES = { library: '/documents' } as const;

export const DOCUMENT_TABS = { LIBRARY: 'library', ESIGN: 'esign' } as const;

/** Documents expiring within this many days are flagged. */
export const EXPIRY_WARNING_DAYS = 30;

export const DOCUMENT_CATEGORIES = [
  'POLICY',
  'CONTRACT',
  'LETTER',
  'IDENTITY',
  'PAYROLL',
  'COMPLIANCE',
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_META: Record<
  DocumentCategory,
  { label: string; icon: LucideIcon; tone: AccentTone }
> = {
  POLICY: { label: 'Policies', icon: ScrollText, tone: 'primary' },
  CONTRACT: { label: 'Contracts', icon: FileSignature, tone: 'violet' },
  LETTER: { label: 'Letters', icon: Mail, tone: 'info' },
  IDENTITY: { label: 'Identity', icon: IdCard, tone: 'warning' },
  PAYROLL: { label: 'Payroll & tax', icon: Landmark, tone: 'success' },
  COMPLIANCE: { label: 'Compliance', icon: BadgeCheck, tone: 'danger' },
};

export const FILE_KINDS = ['PDF', 'DOCX', 'XLSX', 'IMAGE'] as const;
export type FileKind = (typeof FILE_KINDS)[number];

export const FILE_KIND_META: Record<FileKind, { icon: LucideIcon; tone: AccentTone; ext: string }> =
  {
    PDF: { icon: FileText, tone: 'danger', ext: 'pdf' },
    DOCX: { icon: FileBadge, tone: 'info', ext: 'docx' },
    XLSX: { icon: FileSpreadsheet, tone: 'success', ext: 'xlsx' },
    IMAGE: { icon: FileImage, tone: 'violet', ext: 'jpg' },
  };

export const DOCUMENT_UPLOAD_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png';

export const ENVELOPE_STATUSES = [
  'OUT_FOR_SIGNATURE',
  'COMPLETED',
  'DECLINED',
  'EXPIRED',
  'VOIDED',
] as const;
export type EnvelopeStatus = (typeof ENVELOPE_STATUSES)[number];

export const ENVELOPE_STATUS_META: Record<EnvelopeStatus, { label: string; tone: StatusTone }> = {
  OUT_FOR_SIGNATURE: { label: 'Out for signature', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  VOIDED: { label: 'Voided', tone: 'neutral' },
};

export const SIGNER_STATUSES = ['PENDING', 'VIEWED', 'SIGNED', 'DECLINED'] as const;
export type SignerStatus = (typeof SIGNER_STATUSES)[number];

export const SIGNER_STATUS_META: Record<SignerStatus, { label: string; tone: StatusTone }> = {
  PENDING: { label: 'Waiting', tone: 'neutral' },
  VIEWED: { label: 'Viewed', tone: 'info' },
  SIGNED: { label: 'Signed', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
};

/** Days a new signature request stays open by default. */
export const SIGNATURE_DUE_DAYS = 7;
