import { z } from 'zod';

import {
  zEmail,
  zEnum,
  zISODate,
  zPersonName,
  zPhone,
  zRequiredText,
} from '@/utils/validation/zodHelpers';

import {
  CANDIDATE_SOURCES,
  CTC_LIMITS,
  MAX_EXPERIENCE_YEARS,
} from '../constants/recruitment.constants';

const zCtc = (label: string) =>
  z
    .number({ error: `${label} is required` })
    .min(CTC_LIMITS.min, `${label} looks too low`)
    .max(CTC_LIMITS.max, `${label} looks too high`);

export const candidateSchema = z.object({
  fullName: zPersonName('Full name'),
  email: zEmail(),
  phone: zPhone(),
  jobId: zRequiredText('Job'),
  source: zEnum(CANDIDATE_SOURCES, 'Source'),
  experienceYears: z
    .number({ error: 'Experience is required' })
    .min(0, 'Experience cannot be negative')
    .max(MAX_EXPERIENCE_YEARS, `At most ${MAX_EXPERIENCE_YEARS} years`),
  currentCompany: z.string().trim().max(120).optional(),
  expectedCtc: zCtc('Expected CTC').optional(),
});

export type CandidateFormInput = z.input<typeof candidateSchema>;
export type CandidateFormValues = z.output<typeof candidateSchema>;

export const rejectCandidateSchema = z.object({
  reason: zRequiredText('Reason'),
});

export type RejectCandidateInput = z.input<typeof rejectCandidateSchema>;
export type RejectCandidateValues = z.output<typeof rejectCandidateSchema>;

export const offerSchema = z.object({
  candidateId: zRequiredText('Candidate'),
  grade: zRequiredText('Grade'),
  ctc: zCtc('Annual CTC'),
  variablePct: z.coerce.number<string>(),
  joiningDate: zISODate('Joining date'),
});

export type OfferFormInput = z.input<typeof offerSchema>;
export type OfferFormValues = z.output<typeof offerSchema>;
