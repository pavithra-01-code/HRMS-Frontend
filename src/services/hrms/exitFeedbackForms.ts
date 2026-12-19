import { apiGet, apiPost, apiPut } from './client';

export type ExitFeedbackQuestionType =
  | 'Rating'
  | 'SingleChoice'
  | 'MultipleChoice'
  | 'ShortText'
  | 'LongText';

export type ExitFeedbackFormOption = { id: string; label: string };

export type ExitFeedbackFormQuestion = {
  id: string;
  questionKey: string;
  questionType: ExitFeedbackQuestionType;
  questionText: string;
  isRequired: boolean;
  displayOrder: number;
  options: ExitFeedbackFormOption[];
  ratingMin?: number | null;
  ratingMax?: number | null;
  ratingMinLabel?: string | null;
  ratingMaxLabel?: string | null;
};

export type ExitFeedbackFormVersionSummary = {
  id: string;
  versionNumber: number;
  status: string;
  name: string;
  publishedDate?: string | null;
  createdDate: string;
};

export type ExitFeedbackFormVersionDetail = {
  id: string;
  versionNumber: number;
  status: string;
  name: string;
  description?: string | null;
  publishedDate?: string | null;
  questions: ExitFeedbackFormQuestion[];
};

export type ExitFeedbackFormListItem = {
  id: string;
  name: string;
  description?: string | null;
  status: string;
  latestPublishedVersionNumber?: number | null;
  activeDraftVersionNumber?: number | null;
  createdDate: string;
  modifiedDate?: string | null;
};

export type ExitFeedbackFormHistory = {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  remarks?: string | null;
  createdDate: string;
};

export type ExitFeedbackFormDetail = {
  id: string;
  name: string;
  description?: string | null;
  status: string;
  activeDraft?: ExitFeedbackFormVersionDetail | null;
  latestPublished?: ExitFeedbackFormVersionDetail | null;
  versions: ExitFeedbackFormVersionSummary[];
  history: ExitFeedbackFormHistory[];
};

export type UpsertExitFeedbackForm = {
  name: string;
  description?: string | null;
  questions: Array<{
    questionKey?: string;
    questionType: ExitFeedbackQuestionType;
    questionText: string;
    isRequired: boolean;
    displayOrder: number;
    options?: ExitFeedbackFormOption[];
    ratingMin?: number | null;
    ratingMax?: number | null;
    ratingMinLabel?: string | null;
    ratingMaxLabel?: string | null;
  }>;
};

export type PagedForms = {
  items: ExitFeedbackFormListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
};

export type ExitFeedbackEligibleCase = {
  offboardingId: string;
  caseNumber: string;
  status: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string | null;
  lastWorkingDate?: string | null;
  alreadyAssigned: boolean;
};

export type ExitFeedbackAssignmentListItem = {
  id: string;
  offboardingId: string;
  caseNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string | null;
  formId: string;
  formName: string;
  formVersionId: string;
  formVersionNumber: number;
  status: string;
  assignedAt: string;
  submittedAt?: string | null;
  finalizedAt?: string | null;
  notifyStatus?: string | null;
  notifyAttemptedAt?: string | null;
};

export type AssignExitFeedbackForm = {
  offboardingId: string;
  employeeId: string;
  formId: string;
  formVersionId: string;
};

export type MyExitFeedbackAssignment = {
  id: string;
  offboardingId: string;
  caseNumber: string;
  formName: string;
  formVersionNumber: number;
  status: string;
  assignedAt: string;
};

export type FeedbackAnswer = {
  questionId: string;
  value?: string | number | string[] | null;
};

export type MyExitFeedbackAssignmentDetail = MyExitFeedbackAssignment & {
  formVersion: ExitFeedbackFormVersionDetail;
  submittedAt?: string | null;
  finalizedAt?: string | null;
  answers: FeedbackAnswer[];
};

export type ExitFeedbackHrReview = {
  id: string;
  offboardingId: string;
  caseNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string | null;
  formId: string;
  formName: string;
  formVersionId: string;
  formVersionNumber: number;
  status: string;
  assignedAt: string;
  submittedAt?: string | null;
  finalizedAt?: string | null;
  notifyStatus?: string | null;
  internalHrNotes?: string | null;
  formVersion: ExitFeedbackFormVersionDetail;
  answers: FeedbackAnswer[];
};

const base = '/api/v1/offboardings/feedback-forms';

function qs(filters?: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const value = params.toString();
  return value ? `?${value}` : '';
}

export const exitFeedbackFormsApi = {
  list: (filters?: { pageNumber?: number; pageSize?: number; searchTerm?: string; status?: string }) =>
    apiGet<PagedForms>(`${base}${qs(filters)}`),
  get: (id: string) => apiGet<ExitFeedbackFormDetail>(`${base}/${id}`),
  getVersion: (id: string, versionId: string) =>
    apiGet<ExitFeedbackFormVersionDetail>(`${base}/${id}/versions/${versionId}`),
  preview: (id: string) => apiGet<ExitFeedbackFormVersionDetail>(`${base}/${id}/preview`),
  create: (body: UpsertExitFeedbackForm) => apiPost<ExitFeedbackFormDetail>(base, body),
  updateDraft: (id: string, body: UpsertExitFeedbackForm) =>
    apiPut<ExitFeedbackFormDetail>(`${base}/${id}`, body),
  publish: (id: string) => apiPost<ExitFeedbackFormDetail>(`${base}/${id}/publish`, {}),
  newDraft: (id: string) => apiPost<ExitFeedbackFormDetail>(`${base}/${id}/new-draft`, {}),
  eligibleCases: (filters?: { pageNumber?: number; pageSize?: number; searchTerm?: string }) =>
    apiGet<{ items: ExitFeedbackEligibleCase[]; totalCount: number }>(
      `${base}/eligible-cases${qs(filters)}`,
    ),
  listAssignments: (filters?: {
    pageNumber?: number;
    pageSize?: number;
    searchTerm?: string;
    status?: string;
  }) =>
    apiGet<{ items: ExitFeedbackAssignmentListItem[]; totalCount: number }>(
      `${base}/assignments${qs(filters)}`,
    ),
  assign: (body: AssignExitFeedbackForm) =>
    apiPost<ExitFeedbackAssignmentListItem>(`${base}/assignments`, body),
  assignmentByOffboarding: (offboardingId: string) =>
    apiGet<ExitFeedbackAssignmentListItem | null>(
      `${base}/assignments/by-offboarding/${offboardingId}`,
    ),
  review: (assignmentId: string) =>
    apiGet<ExitFeedbackHrReview>(`${base}/assignments/${assignmentId}/review`),
  saveReviewNotes: (assignmentId: string, body: { internalHrNotes?: string | null }) =>
    apiPut<ExitFeedbackHrReview>(`${base}/assignments/${assignmentId}/review-notes`, body),
  markReviewed: (assignmentId: string, body: { internalHrNotes?: string | null }) =>
    apiPost<ExitFeedbackHrReview>(`${base}/assignments/${assignmentId}/review`, body),
  finalize: (assignmentId: string, body: { internalHrNotes?: string | null }) =>
    apiPost<ExitFeedbackHrReview>(`${base}/assignments/${assignmentId}/finalize`, body),
};

export const exitFeedbackFormKeys = {
  all: ['exit-feedback-forms'] as const,
  list: (filters: unknown) => [...exitFeedbackFormKeys.all, 'list', filters] as const,
  detail: (id: string) => [...exitFeedbackFormKeys.all, 'detail', id] as const,
  eligibleCases: (filters: unknown) => [...exitFeedbackFormKeys.all, 'eligible', filters] as const,
  assignments: (filters: unknown) => [...exitFeedbackFormKeys.all, 'assignments', filters] as const,
};
