import type { AxiosRequestConfig } from 'axios';

import { apiDelete, apiGet, apiPost, apiPostForm, apiPut } from '@/services/hrms/client';

const skip = { skipAuthRefresh: true } as const;

export type ReferralJobCard = {
  jobCode: string;
  title: string;
  department?: string | null;
  location?: string | null;
  employmentType?: string | null;
  workMode?: string | null;
  description?: string | null;
  requirements?: string | null;
  acceptingApplications: boolean;
};

export type ReferralApplicationStart = {
  state: string;
  message?: string | null;
  accountExists: boolean;
  candidateEmail: string;
  candidateName: string;
  referrerName?: string | null;
  referrerTitle?: string | null;
  organizationName?: string | null;
  referredOn: string;
  job: ReferralJobCard;
  resumeParsingAvailable: boolean;
};

export type ReferralWorkItem = {
  jobTitle?: string;
  company?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  currentlyWorking?: boolean;
  description?: string;
};

export type ReferralEducationItem = {
  institution?: string;
  degree?: string;
  fieldOfStudy?: string;
  grade?: string;
  startDate?: string;
  endDate?: string;
};

export type ReferralLanguageItem = {
  language?: string;
  reading?: string;
  speaking?: string;
  writing?: string;
};

export type ResumeExtractionSummary = {
  status: 'Succeeded' | 'Partial' | 'Failed' | 'Skipped' | string;
  message?: string | null;
  extractedAt?: string | null;
  parserVersion?: string | null;
  personalFieldsCount: number;
  workCount: number;
  educationCount: number;
  skillsCount: number;
  languagesCount: number;
  certificationsCount: number;
  extractedSections: string[];
};

export type ReferralApplicationForm = {
  givenName?: string;
  familyName?: string;
  preferredName?: string;
  dateOfBirth?: string;
  gender?: string;
  country?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  phone?: string;
  countryCode?: string;
  work: ReferralWorkItem[];
  education: ReferralEducationItem[];
  languages: ReferralLanguageItem[];
  skills: string[];
  certifications: string[];
  answers: Record<string, string>;
  acceptTerms: boolean;
  autoFilledFields: string[];
  extraction?: ResumeExtractionSummary | null;
};

export type ReferralQuestion = {
  code: string;
  prompt: string;
  help?: string | null;
  type: string;
  required: boolean;
  voluntary: boolean;
  options: string[];
};

export type ReferralWorkspace = {
  step: number;
  status: string;
  completionPercent: number;
  form: ReferralApplicationForm;
  questions: ReferralQuestion[];
  disclosures: ReferralQuestion[];
  terms: { version: string; text: string };
  resumeFileName?: string | null;
  resumeParsingAvailable: boolean;
  jobCode?: string | null;
};

export type ReferralAuthResult = {
  sessionToken: string;
  sessionExpiresAt: string;
  workspace: ReferralWorkspace;
};

function sessionConfig(session?: string): AxiosRequestConfig {
  return {
    ...skip,
    headers: session ? { 'X-Referral-Session': session } : undefined,
  };
}

export function emptyForm(): ReferralApplicationForm {
  return {
    work: [],
    education: [],
    languages: [],
    skills: [],
    certifications: [],
    answers: {},
    acceptTerms: false,
    autoFilledFields: [],
    extraction: null,
  };
}

export const referralApplicationApi = {
  start: (token: string) => apiGet<ReferralApplicationStart>(`/referral-applications/${token}`, skip),
  createAccount: (token: string, password: string, confirmPassword: string) =>
    apiPost<ReferralAuthResult>(`/referral-applications/${token}/account`, { password, confirmPassword }, skip),
  signIn: (token: string, password: string) =>
    apiPost<ReferralAuthResult>(`/referral-applications/${token}/sign-in`, { password }, skip),
  workspace: (token: string, session: string) =>
    apiGet<ReferralWorkspace>(`/referral-applications/${token}/application`, sessionConfig(session)),
  save: (token: string, session: string, step: number, form: ReferralApplicationForm) =>
    apiPut<ReferralWorkspace>(`/referral-applications/${token}/application`, { step, form }, sessionConfig(session)),
  uploadResume: (token: string, session: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return apiPostForm<ReferralWorkspace>(`/referral-applications/${token}/resume`, body, sessionConfig(session));
  },
  retryResumeExtraction: (token: string, session: string) =>
    apiPost<ReferralWorkspace>(`/referral-applications/${token}/resume/extract`, undefined, sessionConfig(session)),
  removeResume: async (token: string, session: string) => {
    await apiDelete(`/referral-applications/${token}/resume`, sessionConfig(session));
    return apiGet<ReferralWorkspace>(`/referral-applications/${token}/application`, sessionConfig(session));
  },
  submit: (token: string, session: string, form: ReferralApplicationForm) =>
    apiPost<{ applicationId: string; jobCode: string; message: string }>(
      `/referral-applications/${token}/submit`,
      form,
      sessionConfig(session),
    ),
};
