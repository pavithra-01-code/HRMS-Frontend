import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { DOCUMENT_CATEGORIES } from '../constants/documents.constants';

export const uploadDocumentSchema = z.object({
  name: zRequiredText('File'),
  sizeBytes: z.number(),
  category: zEnum(DOCUMENT_CATEGORIES, 'Category'),
  ownerId: z.string().optional(),
  expiresOn: zISODate('Expiry date').optional(),
});

export type UploadDocumentInput = z.input<typeof uploadDocumentSchema>;
export type UploadDocumentValues = z.output<typeof uploadDocumentSchema>;

export const signatureRequestSchema = z.object({
  documentId: zRequiredText('Document'),
  signerId: zRequiredText('Signer'),
  hrCountersign: z.boolean(),
  dueOn: zISODate('Due date'),
  message: z.string().trim().max(500, 'Keep the message under 500 characters').optional(),
});

export type SignatureRequestInput = z.input<typeof signatureRequestSchema>;
export type SignatureRequestValues = z.output<typeof signatureRequestSchema>;
