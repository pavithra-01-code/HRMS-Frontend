import { apiDelete, apiGet, apiPost, apiPut, http } from './client';

export type CandCompany = {
  id: string;
  name: string;
  code: string;
  locationDisplay?: string | null;
  country?: string | null;
  city?: string | null;
  state?: string | null;
};

export type CandLookup = {
  id: string;
  name: string;
  organizationId?: string | null;
  isLead?: boolean;
  email?: string | null;
};

export type CandLookups = {
  companies: CandCompany[];
  departments: CandLookup[];
  designations: CandLookup[];
  shifts: CandLookup[];
  locations: CandLookup[];
  managers: CandLookup[];
};

export type CandPolicy = {
  id: string;
  organizationCompanyGuid?: string | null;
  organizationCompanyName?: string | null;
  organizationCompanyCode?: string | null;
  title: string;
  category?: string | null;
  contentHtml: string;
  policyVersion: number;
  isMandatory: boolean;
  displayOrder: number;
  isActive: boolean;
};

export type CandQuizOption = { id: string; text: string };
export type CandQuizQuestion = { id: string; text: string; options: CandQuizOption[]; correctOptionId?: string | null; points?: number };

export type CandQuiz = {
  id: string;
  organizationCompanyGuid?: string | null;
  organizationCompanyName?: string | null;
  organizationCompanyCode?: string | null;
  policyGuid?: string | null;
  policyTitle?: string | null;
  title: string;
  instructions?: string | null;
  passingPercent: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showScore: boolean;
  showAnswers: boolean;
  isActive: boolean;
  questions: CandQuizQuestion[];
};

export type CandVideo = {
  id: string;
  title: string;
  youtubeUrl: string;
  requiredWatchPercent: number;
  displayOrder: number;
};

export type CandTemplateVideo = {
  existingVideoGuid?: string | null;
  youtubeUrl: string;
  title?: string | null;
  requiredWatchPercent: number;
  displayOrder: number;
};

export type CandTemplate = {
  id: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  organizationCompanyGuid?: string | null;
  organizationCompanyName?: string | null;
  organizationCompanyCode?: string | null;
  organizationLocationDisplay?: string | null;
  steps: string[];
  requiredDocumentTypes: string[];
  policyGuids: string[];
  quizGuid?: string | null;
  quizGuids: string[];
  videoGuids: string[];
  passingPercent: number;
  maxQuizAttempts: number;
  requiredVideoWatchPercent: number;
  isActive: boolean;
};

export type CandInvitationRow = {
  id: string;
  templateId?: string | null;
  templateName?: string | null;
  firstName: string;
  lastName: string;
  personalEmail: string;
  status: string;
  expiresAt: string;
  submittedAt?: string | null;
  createdDate: string;
};

export type EligibleAcceptedCandidate = {
  offerId: string;
  offerNumber: string;
  candidateId: string;
  candidateName: string;
  candidateCode?: string | null;
  email: string;
  phone?: string | null;
  jobApplicationId?: string | null;
  jobCode?: string | null;
  designation?: string | null;
  department?: string | null;
  offerAcceptedAt?: string | null;
  proposedJoinDate?: string | null;
  onboardingStatus: string;
};

export type CandDocument = {
  id: string;
  documentType: string;
  fileName: string;
  fileUrl?: string | null;
  contentType?: string | null;
  fileSizeBytes?: number | null;
  status: string;
};

export type CandInvitationDetail = CandInvitationRow & {
  remarks?: string | null;
  reviewerRemarks?: string | null;
  profile?: Record<string, unknown> | null;
  openedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  convertedEmployeeGuid?: string | null;
  convertedEmployeeCode?: string | null;
  convertedAt?: string | null;
  documents: CandDocument[];
  policyAcknowledgements: { id: string; policyGuid: string; policyVersion: number; acceptedName: string; acceptedAt: string }[];
  quizAttempts: { id: string; quizGuid: string; attemptNumber: number; score: number; percent: number; passed: boolean; completedAt?: string | null }[];
  auditTrail: { id: number; action: string; oldStatus?: string | null; newStatus?: string | null; remarks?: string | null; createdDate: string }[];
};

const root = "/api/v1/candidate-onboardings";
const qs = (params: Record<string, string | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const extra = query.toString();
  return extra ? `?${extra}` : "";
};

export const candidateOnboardingApi = {
  access: () => apiGet<{ canCreate: boolean; canManageTemplates: boolean; canReview: boolean; canConvert: boolean }>(`${root}/access-context`),
  lookups: () => apiGet<CandLookups>(`${root}/lookups`),
  policies: () => apiGet<CandPolicy[]>(`${root}/policies`),
  policy: (id: string) => apiGet<CandPolicy>(`${root}/policies/${id}`),
  createPolicy: (body: unknown) => apiPost<CandPolicy>(`${root}/policies`, body),
  createPolicyBatch: (body: unknown) => apiPost<CandPolicy[]>(`${root}/policies/batch`, body),
  updatePolicy: (id: string, body: unknown) => apiPut<CandPolicy>(`${root}/policies/${id}`, body),
  deletePolicy: (id: string) => apiDelete(`${root}/policies/${id}`),
  quizzes: () => apiGet<CandQuiz[]>(`${root}/quizzes`),
  quiz: (id: string) => apiGet<CandQuiz>(`${root}/quizzes/${id}`),
  createQuiz: (body: unknown) => apiPost<CandQuiz>(`${root}/quizzes`, body),
  updateQuiz: (id: string, body: unknown) => apiPut<CandQuiz>(`${root}/quizzes/${id}`, body),
  deleteQuiz: (id: string) => apiDelete(`${root}/quizzes/${id}`),
  templates: () => apiGet<CandTemplate[]>(`${root}/templates`),
  createTemplate: (body: unknown) => apiPost<CandTemplate>(`${root}/templates`, body),
  updateTemplate: (id: string, body: unknown) => apiPut<CandTemplate>(`${root}/templates/${id}`, body),
  deleteTemplate: (id: string) => apiDelete(`${root}/templates/${id}`),
  video: (id: string) => apiGet<CandVideo>(`${root}/videos/${id}`),
  invitations: (filters: { searchTerm?: string; status?: string }) =>
    apiGet<{ items: CandInvitationRow[]; totalCount: number }>(`${root}/filter${qs({ ...filters, pageNumber: "1", pageSize: "100" })}`),
  invitation: (id: string) => apiGet<CandInvitationDetail>(`${root}/${id}`),
  createInvitation: (body: unknown) => apiPost<CandInvitationDetail>(root, body),
  eligibleAcceptedOffers: () => apiGet<EligibleAcceptedCandidate[]>(`${root}/eligible-accepted-offers`),
  createInvitationFromOffer: (body: {
    offerId: string;
    templateId?: string;
    expiresInDays?: number;
    remarks?: string;
    sendImmediately?: boolean;
  }) => apiPost<CandInvitationDetail>(`${root}/from-offer`, body),
  sendInvitation: (id: string) =>
    apiPost<{ invitation: CandInvitationDetail; portalUrl?: string; accessToken?: string }>(`${root}/${id}/send`, undefined, { timeout: 45_000 }),
  deleteInvitation: (id: string) => apiDelete(`${root}/${id}`),
  act: (id: string, action: "approve" | "reject" | "request-correction" | "cancel", remarks?: string) =>
    apiPost<CandInvitationDetail>(`${root}/${id}/${action}`, { remarks }),
  convert: (id: string, body: unknown) =>
    apiPost<{ invitationId: string; employeeId: string; employeeCode?: string | null; alreadyConverted?: boolean; emailSent?: boolean }>(`${root}/${id}/convert`, body, { timeout: 45_000 }),
  hrPack: (id: string) => http.get<Blob>(`${root}/${id}/hr-pack`, { responseType: "blob" }),
  documentFile: (invitationId: string, documentId: string, disposition: "inline" | "attachment" = "inline") =>
    http.get<Blob>(`${root}/${invitationId}/documents/${documentId}`, { responseType: "blob", params: { disposition } })
};

export const candidateOnboardingKeys = {
  all: ["candidate-onboarding"] as const,
  lookups: ["candidate-onboarding", "lookups"] as const,
  policies: ["candidate-onboarding", "policies"] as const,
  quizzes: ["candidate-onboarding", "quizzes"] as const,
  templates: ["candidate-onboarding", "templates"] as const,
  invitations: (filters: Record<string, string | undefined>) => ["candidate-onboarding", "invitations", filters] as const,
  invitation: (id: string) => ["candidate-onboarding", "invitation", id] as const,
  eligibleAccepted: ["candidate-onboarding", "eligible-accepted"] as const
};

export function companyLabel(
  company?: {
    name?: string | null;
    code?: string | null;
    organizationCompanyName?: string | null;
    organizationCompanyCode?: string | null;
  } | null,
) {
  const name = company?.name || company?.organizationCompanyName;
  const code = company?.code || company?.organizationCompanyCode;
  if (!name && !code) return "—";
  return code ? `${name} (${code})` : (name ?? "—");
}
