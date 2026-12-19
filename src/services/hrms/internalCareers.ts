import { apiDelete, apiDownload, apiGet, apiPost } from './client';

export type InternalFilterOptions = {
  departments: string[];
  locations: string[];
  workModes: string[];
  employmentTypes: string[];
  experienceRanges: string[];
};

export type InternalOpportunityCard = {
  id: string;
  requisitionId: string;
  jobCode: string;
  title: string;
  department?: string | null;
  location?: string | null;
  experienceRange?: string | null;
  workMode?: string | null;
  employmentType?: string | null;
  openings: number;
  closingDate?: string | null;
  postedDate?: string | null;
  isNew: boolean;
  isBookmarked: boolean;
  allowInternalApplications: boolean;
  allowEmployeeReferrals: boolean;
};

export type InternalOpportunityPage = {
  items: InternalOpportunityCard[];
  total: number;
  page: number;
  pageSize: number;
  opportunityCount: number;
};

export type InternalOpportunityDetail = InternalOpportunityCard & {
  designation?: string | null;
  description?: string | null;
  responsibilities?: string | null;
  requirements?: string | null;
  skills?: string | null;
  hasApplied: boolean;
  myApplicationId?: string | null;
};

export type ApplicationCategory =
  | 'Under Review'
  | 'Interview'
  | 'Offer'
  | 'Selected'
  | 'Closed';

export type InternalApplicationRow = {
  id: string;
  jobPostingId: string;
  requisitionId: string;
  jobCode: string;
  title: string;
  department?: string | null;
  stage: string;
  category: ApplicationCategory | string;
  source: string;
  appliedOn: string;
  location?: string | null;
  workMode?: string | null;
  openings?: number | null;
  canWithdraw: boolean;
};

export type InternalApplicationSummary = {
  total: number;
  underReview: number;
  interview: number;
  offer: number;
  selected: number;
  closed: number;
};

export type InternalApplicationPage = {
  items: InternalApplicationRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: InternalApplicationSummary;
};

export type InternalApplicationProgressStep = {
  key: string;
  label: string;
  state: 'complete' | 'current' | 'upcoming' | string;
  completedOn?: string | null;
};

export type InternalApplicationDocument = {
  id: string;
  documentType: string;
  documentName: string;
  contentType?: string | null;
  uploadedOn: string;
  canDownload: boolean;
};

export type InternalApplicationActivity = {
  at: string;
  title: string;
  detail?: string | null;
};

export type InternalApplicationDetail = {
  id: string;
  jobPostingId: string;
  requisitionId: string;
  jobCode: string;
  title: string;
  department?: string | null;
  designation?: string | null;
  stage: string;
  category: string;
  statusLabel: string;
  statusMessage: string;
  source: string;
  appliedOn: string;
  location?: string | null;
  workMode?: string | null;
  openings?: number | null;
  canWithdraw: boolean;
  employeeName?: string | null;
  employeeCode?: string | null;
  currentDesignation?: string | null;
  experienceYears?: number | null;
  skills?: string | null;
  remarks?: string | null;
  progress: InternalApplicationProgressStep[];
  documents: InternalApplicationDocument[];
  activity: InternalApplicationActivity[];
};

/** Employee-facing referral — no ATS stage/status fields. */
export type InternalReferralRow = {
  id: string;
  jobPostingId?: string | null;
  requisitionId?: string | null;
  jobCode: string;
  title: string;
  department?: string | null;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string | null;
  referredOn: string;
};

export type InternalReferralPage = {
  items: InternalReferralRow[];
  total: number;
  page: number;
  pageSize: number;
};

export type InternalReferralDocument = {
  id: string;
  documentType: string;
  documentName: string;
  contentType?: string | null;
  uploadedOn: string;
  canDownload: boolean;
};

export type InternalReferralActivity = {
  at: string;
  title: string;
  detail?: string | null;
};

export type InternalReferralDetail = {
  id: string;
  jobPostingId?: string | null;
  requisitionId?: string | null;
  jobCode: string;
  title: string;
  department?: string | null;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string | null;
  referredOn: string;
  referrerName?: string | null;
  referrerEmployeeCode?: string | null;
  remarks?: string | null;
  location?: string | null;
  experienceYears?: number | null;
  skills?: string | null;
  currentCompany?: string | null;
  currentDesignation?: string | null;
  documents: InternalReferralDocument[];
  activity: InternalReferralActivity[];
  relationship?: string | null;
  linkStatus?: string | null;
};

export type ReferralsQuery = {
  search?: string;
  page?: number;
  pageSize?: number;
};

export type InternalApplyPayload = {
  jobPostingId: string;
  phone?: string;
  countryCode?: string;
  experienceYears?: number | null;
  skills?: string;
  currentDesignation?: string;
  remarks?: string;
  resumeBase64?: string;
  resumeFileName?: string;
};

export type InternalReferPayload = {
  jobPostingId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  countryCode?: string;
  gender?: string;
  location?: string;
  experienceYears?: number | null;
  skills?: string;
  currentCompany?: string;
  currentDesignation?: string;
  remarks?: string;
  resumeBase64?: string;
  resumeFileName?: string;
  relationship: string;
};

export type OpportunityQuery = {
  search?: string;
  department?: string;
  location?: string;
  workMode?: string;
  employmentType?: string;
  experience?: string;
  page?: number;
  pageSize?: number;
};

export type ApplicationsQuery = {
  search?: string;
  category?: string;
  page?: number;
  pageSize?: number;
};

const base = '/v1/me/careers';

function toQuery(params: Record<string, string | number | undefined | null>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === 'All') return;
    query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : '';
}

const careersRoot = ['internal-careers'] as const;

export const internalCareersKeys = {
  all: careersRoot,
  opportunities: (params: OpportunityQuery) => [...careersRoot, 'opportunities', params] as const,
  detail: (id: string) => [...careersRoot, 'detail', id] as const,
  filters: [...careersRoot, 'filters'] as const,
  count: [...careersRoot, 'count'] as const,
  applications: (params?: ApplicationsQuery) => [...careersRoot, 'applications', params ?? {}] as const,
  application: (id: string) => [...careersRoot, 'application', id] as const,
  applicationsSummary: [...careersRoot, 'applications-summary'] as const,
  referrals: (params?: ReferralsQuery) => [...careersRoot, 'referrals', params ?? {}] as const,
  referral: (id: string) => [...careersRoot, 'referral', id] as const,
  bookmarks: [...careersRoot, 'bookmarks'] as const,
};

export const internalCareersApi = {
  count: () => apiGet<number>(`${base}/count`),
  filters: (signal?: AbortSignal) =>
    apiGet<InternalFilterOptions>(`${base}/filters`, signal ? { signal } : undefined),
  opportunities: (params: OpportunityQuery = {}, signal?: AbortSignal) =>
    apiGet<InternalOpportunityPage>(
      `${base}/opportunities${toQuery(params)}`,
      signal ? { signal } : undefined,
    ),
  opportunity: (id: string, signal?: AbortSignal) =>
    apiGet<InternalOpportunityDetail>(
      `${base}/opportunities/${id}`,
      signal ? { signal } : undefined,
    ),
  bookmarks: () => apiGet<Array<{ id: string; jobPostingId: string; jobCode: string; title: string }>>(`${base}/bookmarks`),
  addBookmark: (id: string) => apiPost<boolean>(`${base}/bookmarks/${id}`, {}),
  removeBookmark: async (id: string) => {
    await apiDelete(`${base}/bookmarks/${id}`);
  },
  apply: (payload: InternalApplyPayload) => apiPost<InternalApplicationRow>(`${base}/apply`, payload),
  refer: (payload: InternalReferPayload) => apiPost<InternalReferralRow>(`${base}/refer`, payload),
  applications: (params: ApplicationsQuery = {}) =>
    apiGet<InternalApplicationPage>(`${base}/applications${toQuery(params)}`),
  applicationsSummary: () => apiGet<InternalApplicationSummary>(`${base}/applications/summary`),
  application: (id: string) => apiGet<InternalApplicationDetail>(`${base}/applications/${id}`),
  withdraw: (id: string) => apiPost<InternalApplicationDetail>(`${base}/applications/${id}/withdraw`, {}),
  downloadDocument: (applicationId: string, documentId: string, fileName?: string) =>
    apiDownload(
      `${base}/applications/${applicationId}/documents/${documentId}/download`,
      fileName ?? 'document',
    ),
  referrals: (params: ReferralsQuery = {}) =>
    apiGet<InternalReferralPage>(`${base}/referrals${toQuery(params)}`),
  referral: (id: string) => apiGet<InternalReferralDetail>(`${base}/referrals/${id}`),
  downloadReferralDocument: (referralId: string, documentId: string, fileName?: string) =>
    apiDownload(`${base}/referrals/${referralId}/documents/${documentId}/download`, fileName ?? 'document'),
};
