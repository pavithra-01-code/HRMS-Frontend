import { apiDownload, apiGet, apiPost, apiPostForm, apiPut } from './client';

export type AtsLookup = { id: string; name: string; code?: string | null };
export type AtsLookups = {
  departments: AtsLookup[];
  designations: AtsLookup[];
  employees: AtsLookup[];
  branches: AtsLookup[];
  stages: string[];
  sources: string[];
  hiringTypes: string[];
  offerStatuses: string[];
};
export type AtsJob = {
  id: string;
  jobCode: string;
  title: string;
  hiringType: string;
  openings: number;
  filled: number;
  status: string;
  approvalStatus: string;
  department?: string | null;
  designation?: string | null;
  applicants: number;
  createdDate: string;
  posted: boolean;
  recruiter?: string | null;
};
export type AtsJobSummary = {
  totalJobIds: number;
  open: number;
  inApproval: number;
  closed: number;
  openPositions: number;
  filledPositions: number;
};
export type AtsJobDetail = AtsJob & {
  branch?: string | null;
  employmentType?: string | null;
  workMode?: string | null;
  priority?: string | null;
  hiringManager?: string | null;
  reportingManager?: string | null;
  departmentId?: string | null;
  designationId?: string | null;
  branchId?: string | null;
  hiringManagerId?: string | null;
  reportingManagerId?: string | null;
  recruiterId?: string | null;
  replacingEmployeeId?: string | null;
  replacingEmployee?: string | null;
  replacementReason?: string | null;
  lastWorkingDate?: string | null;
  minExperienceYears?: number | null;
  maxExperienceYears?: number | null;
  skills?: string | null;
  description?: string | null;
  approvedDate?: string | null;
  targetClosureDate?: string | null;
  closedDate?: string | null;
  closedReason?: string | null;
  approvalRemarks?: string | null;
  postingLinks: string[];
  postingStatus?: string | null;
  postedDate?: string | null;
  closingDate?: string | null;
  totalApplicants: number;
  inPipeline: number;
  shortlisted: number;
  rejected: number;
  pipelineStage: string;
  applicantList: AtsApplicant[];
  interviews: AtsInterview[];
  documents: AtsDocument[];
  offers: AtsOffer[];
  activity: AtsAudit[];
};
export type AtsDashboard = {
  openJobs: number;
  activeCandidates: number;
  interviewsPending: number;
  offersPending: number;
  offersReleased: number;
  hires: number;
  averageTimeToHireDays?: number | null;
  pipeline: { stage: string; count: number }[];
  recentJobs: AtsJob[];
  tasks: string[];
};
export type AtsApplicant = {
  applicationId: string;
  candidateId: string;
  name: string;
  email: string;
  phone?: string | null;
  jobCode?: string | null;
  title?: string | null;
  stage: string;
  source?: string | null;
  experienceYears?: number | null;
  location?: string | null;
  appliedOn: string;
  referringEmployeeCode?: string | null;
  referringEmployeeName?: string | null;
  hasResume?: boolean;
  gender?: string | null;
  currentCompany?: string | null;
  currentDesignation?: string | null;
};
export type AtsApplicantSummary = {
  totalApplicants: number;
  referral: number;
  careerPage: number;
  recruiterUpload: number;
};
export type AtsApplicantPage = {
  items: AtsApplicant[];
  total: number;
  page: number;
  pageSize: number;
};
export type AtsApplicantFilters = {
  search?: string;
  source?: string;
  stage?: string;
  jobId?: string;
  sort?: string;
  desc?: boolean;
  page?: number;
  pageSize?: number;
  from?: string;
  to?: string;
  /** Funnel drill-down: applicants who reached this pipeline stage (Joined → Hired). */
  reachedStage?: string;
  /** Timeline drill-down: applicants who completed the labeled stage transition. */
  timelineStage?: string;
};
export type AtsReferralSummary = {
  total: number;
  pendingReview: number;
  shortlisted: number;
  rejected: number;
  hired: number;
};
export type AtsDuplicatePair = {
  candidateAId: string;
  nameA: string;
  emailA: string;
  phoneA?: string | null;
  createdA: string;
  applicationsA: number;
  candidateBId: string;
  nameB: string;
  emailB: string;
  phoneB?: string | null;
  createdB: string;
  applicationsB: number;
  matchType: string;
  reviewStatus: string;
};
export type AtsImportPreviewRow = {
  rowNumber: number;
  name: string;
  mobile?: string | null;
  email: string;
  jobCode?: string | null;
  source?: string | null;
  status: string;
  errors?: string | null;
  isDuplicate: boolean;
};
export type AtsImportPreview = {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  potentialDuplicates: number;
  rows: AtsImportPreviewRow[];
};
export type AtsImportResult = {
  created: number;
  reused: number;
  skipped: number;
  duplicates: number;
  errors: string[];
  rows?: AtsImportPreviewRow[] | null;
};
export type AtsEmployeeResolve = { employeeCode: string; name: string; id: string };
export type AtsProfile = {
  applicationId: string;
  candidateId: string;
  name: string;
  email: string;
  phone?: string | null;
  jobCode?: string | null;
  title: string;
  stage: string;
  source?: string | null;
  gender?: string | null;
  location?: string | null;
  experienceYears?: number | null;
  skills?: string | null;
  currentCtc?: number | null;
  expectedCtc?: number | null;
  remarks?: string | null;
  hasResume: boolean;
  referringEmployeeCode?: string | null;
  referringEmployeeName?: string | null;
  currentCompany?: string | null;
  currentDesignation?: string | null;
  relevantExperienceYears?: number | null;
  noticePeriodDays?: number | null;
  highestQualification?: string | null;
  specialization?: string | null;
  university?: string | null;
  graduationYear?: number | null;
  secondarySkills?: string | null;
  technicalSkills?: string | null;
  certifications?: string | null;
  previousEmployment?: string | null;
  applications: AtsApplicant[];
  timeline: { fromStage?: string | null; toStage: string; reason?: string | null; at: string }[];
  interviews: AtsInterview[];
  documents: AtsDocument[];
  offer?: AtsOffer | null;
};
export type AtsPanelMember = {
  employeeId: string;
  name: string;
  hasLogin: boolean;
};
export type AtsInterview = {
  id: string;
  candidate: string;
  email?: string | null;
  jobCode?: string | null;
  stage: string;
  panel?: string | null;
  panelMembers?: AtsPanelMember[] | null;
  when: string;
  mode?: string | null;
  meetingLink?: string | null;
  instructions?: string | null;
  status: string;
  feedbackOverdue: boolean;
};
export type AtsDocument = {
  id: string;
  applicationId?: string | null;
  candidate: string;
  email?: string | null;
  jobCode?: string | null;
  title?: string | null;
  documentType: string;
  name?: string | null;
  status: string;
  notes?: string | null;
  required: boolean;
};
export type AtsOffer = {
  id: string;
  candidate: string;
  email?: string | null;
  jobCode?: string | null;
  title?: string | null;
  ctc: number;
  status: string;
  response?: string | null;
  offerDate: string;
  joinDate?: string | null;
  revision: number;
  breakupJson?: string | null;
  offerNumber?: string | null;
  expiryDate?: string | null;
  department?: string | null;
};
export type AtsJobPostingChannel = {
  id: string;
  platformType: string;
  platformName: string;
  websiteUrl?: string | null;
  jobPostingUrl?: string | null;
  postingStatus: string;
  publishedDate?: string | null;
  expiryDate?: string | null;
  remarks?: string | null;
  sortOrder: number;
  selected?: boolean;
};
export type AtsJobPostingRow = {
  id: string;
  requisitionId?: string | null;
  jobCode: string;
  title: string;
  department?: string | null;
  postingType: string;
  audience?: string | null;
  applications: number;
  referrals: number;
  status: string;
  postedDate?: string | null;
  expiryDate?: string | null;
  channelCount: number;
  publishedChannelCount: number;
};
export type AtsJobPostingDetail = AtsJobPostingRow & {
  designation?: string | null;
  hiringType?: string | null;
  openings: number;
  filled: number;
  hiringManager?: string | null;
  recruiter?: string | null;
  location?: string | null;
  targetJoiningDate?: string | null;
  description?: string | null;
  allowInternalApplications: boolean;
  allowEmployeeReferrals: boolean;
  notifyInApp: boolean;
  notifyEmail: boolean;
  notificationTitle?: string | null;
  notificationMessage?: string | null;
  internalConfigJson?: string | null;
  channels: AtsJobPostingChannel[];
  applicationItems: AtsApplicant[];
  referralItems: AtsApplicant[];
  activity: AtsAudit[];
};
export type AtsJobPostingSave = {
  postingId?: string | null;
  requisitionId: string;
  postingType: string;
  audience?: string | null;
  status: string;
  postedDate?: string | null;
  expiryDate?: string | null;
  allowInternalApplications: boolean;
  allowEmployeeReferrals: boolean;
  notifyInApp: boolean;
  notifyEmail: boolean;
  notificationTitle?: string | null;
  notificationMessage?: string | null;
  internalConfigJson?: string | null;
  channels: AtsJobPostingChannel[];
};
export type AtsConfig = {
  id: string;
  category: string;
  code: string;
  name: string;
  payloadJson: string;
  isActive: boolean;
  sortOrder: number;
};
export type AtsOfferLetterTemplateCard = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  letterType: string;
  layoutStyle: string;
  isDefault: boolean;
  isActive: boolean;
};
export type AtsOfferLetterTermField = {
  key: string;
  label: string;
  enabled: boolean;
  valueTemplate: string;
};
export type AtsOfferLetterSections = {
  showConfidential: boolean;
  showBullets: boolean;
  showTerms: boolean;
  showHrSign: boolean;
  showCandidateSign: boolean;
  showFooterBar: boolean;
};
export type AtsOfferLetterTemplate = AtsOfferLetterTemplateCard & {
  confidentialLabel: string;
  documentTitle: string;
  brand: string;
  place: string;
  officeAddress: string;
  workingHours: string;
  introHtml: string;
  bullets: string[];
  bodyHtml: string;
  closingHtml: string;
  hrName: string;
  hrTitle: string;
  showCandidateSignBlock: boolean;
  candidateSignLabel: string;
  logoBase64?: string | null;
  gstin?: string;
  cin?: string;
  email?: string;
  phone?: string;
  website?: string;
  footerAddress?: string;
  sections?: AtsOfferLetterSections | null;
  termFields?: AtsOfferLetterTermField[] | null;
};
export type AtsOfferLetterTemplateSave = {
  templateId?: string | null;
  code: string;
  name: string;
  description?: string | null;
  letterType: string;
  layoutStyle: string;
  isDefault: boolean;
  isActive: boolean;
  confidentialLabel: string;
  documentTitle: string;
  brand: string;
  place: string;
  officeAddress: string;
  workingHours: string;
  introHtml: string;
  bullets: string[];
  bodyHtml: string;
  closingHtml: string;
  hrName: string;
  hrTitle: string;
  showCandidateSignBlock: boolean;
  candidateSignLabel: string;
  logoBase64?: string | null;
  gstin?: string;
  cin?: string;
  email?: string;
  phone?: string;
  website?: string;
  footerAddress?: string;
  sections?: AtsOfferLetterSections;
  termFields?: AtsOfferLetterTermField[];
};
export type AtsCorrectionEmail = {
  id: string;
  sentAt: string;
  to: string;
  subject: string;
  html: string;
  status: 'sent' | 'failed' | 'not_configured' | string;
  items: number;
};
export type AtsAudit = {
  id: string;
  category: string;
  action: string;
  previousJson?: string | null;
  updatedJson?: string | null;
  at: string;
};
export type AtsReport = {
  openJobs: number;
  applicants: number;
  interviews: number;
  offersReleased: number;
  hires: number;
  averageTimeToHireDays?: number | null;
  funnel: { stage: string; count: number }[];
  sources: { source: string; count: number }[];
  jobs: {
    jobCode: string;
    title: string;
    openings: number;
    applicants: number;
    hired: number;
    status: string;
    conversionPercent?: number;
  }[];
  stageTimeline: { stage: string; averageDays: number }[];
  insights: string[];
  trends?: {
    openJobsDelta: number;
    applicantsDeltaPercent: number;
    interviewsDeltaPercent: number;
    offersDeltaPercent: number;
    hiresDeltaPercent: number;
    timeToHireDeltaDays?: number | null;
  } | null;
  pendingFeedback?: number;
};

export type AtsJobFilters = {
  search?: string;
  status?: string;
  hiringType?: string;
  department?: string;
  tab?: string;
};

const root = '/v1/ats';

export const atsApi = {
  lookups: () => apiGet<AtsLookups>(`${root}/lookups`),
  dashboard: () => apiGet<AtsDashboard>(`${root}/dashboard`),
  jobSummary: () => apiGet<AtsJobSummary>(`${root}/jobs/summary`),
  jobs: (filters: AtsJobFilters = {}) =>
    apiGet<AtsJob[]>(`${root}/jobs`, {
      params: {
        search: filters.search,
        status: filters.status,
        hiringType: filters.hiringType,
        department: filters.department,
        tab: filters.tab,
      },
    }),
  jobDetail: (id: string) => apiGet<AtsJobDetail>(`${root}/jobs/${id}`),
  createJob: (body: Record<string, unknown>) => apiPost<AtsJob>(`${root}/jobs`, body),
  updateJob: (id: string, body: Record<string, unknown>) => apiPut<AtsJob>(`${root}/jobs/${id}`, body),
  submitJob: (id: string) => apiPost<AtsJob>(`${root}/jobs/${id}/submit`),
  decideJob: (id: string, decision: string, remarks?: string) =>
    apiPost<AtsJob>(`${root}/jobs/${id}/decide`, { decision, remarks }),
  approveJob: (id: string) => apiPost<AtsJob>(`${root}/jobs/${id}/approve`),
  postJob: (id: string, link?: string) => apiPost<AtsJob>(`${root}/jobs/${id}/post`, { link }),
  closeJob: (id: string, reason?: string) => apiPost<AtsJob>(`${root}/jobs/${id}/close`, { reason }),
  assignRecruiter: (id: string, recruiterId: string) =>
    apiPost<AtsJob>(`${root}/jobs/${id}/assign-recruiter`, { recruiterId }),
  jobPostings: (filters: { search?: string; status?: string; department?: string } = {}) =>
    apiGet<AtsJobPostingRow[]>(`${root}/job-postings`, { params: filters }),
  jobPosting: (id: string) => apiGet<AtsJobPostingDetail>(`${root}/job-postings/${id}`),
  saveJobPosting: (body: AtsJobPostingSave) =>
    body.postingId
      ? apiPut<AtsJobPostingDetail>(`${root}/job-postings/${body.postingId}`, body)
      : apiPost<AtsJobPostingDetail>(`${root}/job-postings`, body),
  closeJobPosting: (id: string) => apiPost<AtsJobPostingDetail>(`${root}/job-postings/${id}/close`),
  applicantSummary: () => apiGet<AtsApplicantSummary>(`${root}/applicants/summary`),
  applicants: (filters: AtsApplicantFilters | string = {}) => {
    const params =
      typeof filters === 'string'
        ? { search: filters, page: 1, pageSize: 200 }
        : {
            search: filters.search,
            source: filters.source,
            stage: filters.stage,
            jobId: filters.jobId,
            sort: filters.sort,
            desc: filters.desc,
            page: filters.page ?? 1,
            pageSize: filters.pageSize ?? 25,
            from: filters.from,
            to: filters.to,
            reachedStage: filters.reachedStage,
            timelineStage: filters.timelineStage,
          };
    return apiGet<AtsApplicantPage>(`${root}/applicants`, { params });
  },
  createApplicant: (body: Record<string, unknown>) => apiPost<AtsApplicant>(`${root}/applicants`, body),
  updateApplicant: (id: string, body: Record<string, unknown>) => apiPut<AtsApplicant>(`${root}/applicants/${id}`, body),
  importTemplate: () => apiDownload(`${root}/applicants/import/template`, 'ats-applicants-template.xlsx'),
  previewImport: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiPostForm<AtsImportPreview>(`${root}/applicants/import/preview`, form);
  },
  importApplicantsFile: (file: File, importValidOnly = true) => {
    const form = new FormData();
    form.append('file', file);
    return apiPostForm<AtsImportResult>(`${root}/applicants/import/file?importValidOnly=${importValidOnly}`, form);
  },
  importApplicants: (csv: string) =>
    apiPost<AtsImportResult>(`${root}/applicants/import`, { csv }),
  referralSummary: () => apiGet<AtsReferralSummary>(`${root}/applicants/referrals/summary`),
  referrals: (filters: { search?: string; stage?: string; jobId?: string; employeeCode?: string } = {}) =>
    apiGet<AtsApplicant[]>(`${root}/applicants/referrals`, { params: filters }),
  duplicates: () => apiGet<AtsDuplicatePair[]>(`${root}/applicants/duplicates`),
  mergeDuplicates: (survivingCandidateId: string, mergedCandidateId: string) =>
    apiPost(`${root}/applicants/duplicates/merge`, { survivingCandidateId, mergedCandidateId }),
  dismissDuplicate: (candidateAId: string, candidateBId: string) =>
    apiPost(`${root}/applicants/duplicates/dismiss`, { candidateAId, candidateBId }),
  resolveEmployee: (code: string) =>
    apiGet<AtsEmployeeResolve | null>(`${root}/employees/resolve`, { params: { code } }),
  uploadResume: (candidateId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiPostForm(`${root}/candidates/${candidateId}/resume`, form);
  },
  profile: (id: string) => apiGet<AtsProfile>(`${root}/applicants/${id}`),
  move: (id: string, toStage: string, reason?: string) => apiPost(`${root}/applications/${id}/move`, { toStage, reason }),
  interviews: () => apiGet<AtsInterview[]>(`${root}/interviews`),
  schedule: (body: Record<string, unknown>) => apiPost<AtsInterview>(`${root}/interviews`, body),
  feedback: (id: string, body: Record<string, unknown>) => apiPost(`${root}/interviews/${id}/feedback`, body),
  documents: () => apiGet<AtsDocument[]>(`${root}/documents`),
  addDocument: (body: Record<string, unknown>) => apiPost<AtsDocument>(`${root}/documents`, body),
  verifyDocument: (id: string, status: string, notes?: string, notifyCandidate = false) =>
    apiPost<{ emailSent?: boolean }>(`${root}/documents/${id}/verify`, { status, notes, notifyCandidate }),
  requestCorrection: (input: { applicationId: string; notes: string; notifyCandidate: boolean }) =>
    apiPost<{ flagged: number; emailSent: boolean }>(`${root}/documents/request-correction`, input),
  correctionEmails: (applicationId: string) =>
    apiGet<AtsCorrectionEmail[]>(`${root}/documents/correction-emails/${applicationId}`),
  offers: () => apiGet<AtsOffer[]>(`${root}/offers`),
  createOffer: (body: Record<string, unknown>) => apiPost<AtsOffer>(`${root}/offers`, body),
  submitOffer: (id: string) => apiPost<AtsOffer>(`${root}/offers/${id}/submit`),
  decideOffer: (
    id: string,
    approve: boolean,
    remarks?: string,
    options?: {
      release?: boolean;
      requestChanges?: boolean;
      notifyCandidate?: boolean;
      notifyEmail?: string | null;
    },
  ) => apiPost<AtsOffer>(`${root}/offers/${id}/decide`, {
    approve,
    remarks,
    release: options?.release ?? false,
    requestChanges: options?.requestChanges ?? false,
    notifyCandidate: options?.notifyCandidate ?? false,
    notifyEmail: options?.notifyEmail ?? null,
  }),
  releaseOffer: (
    id: string,
    body?: { remarks?: string; notifyCandidate?: boolean; notifyEmail?: string | null },
  ) => apiPost<AtsOffer>(`${root}/offers/${id}/release`, body ?? {}),
  respondOffer: (id: string, response: string, joinDate?: string) => apiPost<AtsOffer>(`${root}/offers/${id}/respond`, { response, joinDate }),
  convertOffer: (id: string) => apiPost<{ employeeId: string; employeeCode: string; message: string }>(`${root}/offers/${id}/convert`),
  config: (category?: string) => apiGet<AtsConfig[]>(`${root}/config`, { params: { category } }),
  saveConfig: (id: string | null, body: Record<string, unknown>) =>
    id ? apiPut<AtsConfig>(`${root}/config/${id}`, body) : apiPost<AtsConfig>(`${root}/config`, body),
  offerLetterTemplates: () => apiGet<AtsOfferLetterTemplateCard[]>(`${root}/offer-letter-templates`),
  offerLetterTemplate: (id: string) => apiGet<AtsOfferLetterTemplate>(`${root}/offer-letter-templates/${id}`),
  saveOfferLetterTemplate: (body: AtsOfferLetterTemplateSave) =>
    body.templateId
      ? apiPut<AtsOfferLetterTemplate>(`${root}/offer-letter-templates/${body.templateId}`, body)
      : apiPost<AtsOfferLetterTemplate>(`${root}/offer-letter-templates`, body),
  setDefaultOfferLetterTemplate: (id: string) =>
    apiPost<AtsOfferLetterTemplateCard[]>(`${root}/offer-letter-templates/${id}/default`),
  setOfferLetterTemplateActive: (id: string, isActive: boolean) =>
    apiPost<AtsOfferLetterTemplateCard[]>(`${root}/offer-letter-templates/${id}/active`, { isActive }),
  previewOfferLetterTemplatePdfUrl: (id: string) => `${root}/offer-letter-templates/${id}/preview.pdf`,
  audit: () => apiGet<AtsAudit[]>(`${root}/audit`),
  reports: (from?: string, to?: string) =>
    apiGet<AtsReport>(`${root}/reports`, { params: { from, to } }),
};
