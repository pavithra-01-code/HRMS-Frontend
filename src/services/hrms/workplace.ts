import { apiDelete, apiGet, apiPost, apiPut } from './client';
import type { PagedResult } from './types';

export type WorkplaceOption = { id: string; name: string; code?: string | null };

export type ExpenseClaimRow = {
  id: string;
  claimNumber: string;
  employeeName: string;
  categoryName: string;
  expenseDate: string;
  amount: number;
  currencyCode: string;
  description?: string | null;
  status: string;
  approvedAmount?: number | null;
  rejectionReason?: string | null;
};

export type GoalRow = {
  id: string;
  employeeName: string;
  title: string;
  description?: string | null;
  targetDate: string;
  weight: number;
  progressPercent: number;
  status: string;
};

export type TrainingRow = {
  id: string;
  code: string;
  title: string;
  trainingType: string;
  startDate: string;
  status: string;
  enrolled: boolean;
  enrollmentStatus?: string | null;
};

export type TicketRow = {
  id: string;
  ticketNumber: string;
  employeeName: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  comments: { author: string; text: string; createdDate: string }[];
};

export type SurveyRow = {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  responded: boolean;
};

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  publishFrom?: string | null;
  publishTo?: string | null;
  isPinned: boolean;
  isActive: boolean;
  audienceType: string;
  targetDepartmentId?: string | null;
  targetBranchId?: string | null;
  audienceLabel: string;
  status: string;
};

export type AnnouncementSummary = {
  total: number;
  published: number;
  scheduled: number;
  draft: number;
};

export type AnnouncementsList = {
  items: AnnouncementRow[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  summary: AnnouncementSummary;
};

export type AnnouncementWrite = {
  title: string;
  body: string;
  isPinned: boolean;
  status: string;
  publishFrom?: string | null;
  publishTo?: string | null;
  audienceType: string;
  targetDepartmentId?: string | null;
  targetBranchId?: string | null;
};

export type JobRow = {
  id: string;
  jobCode: string;
  title: string;
  employmentType: string;
  openings: number;
  status: string;
};

export type CandidateRow = {
  id: string;
  name: string;
  email: string;
  jobTitle?: string | null;
  status: string;
};

export type RosterRow = {
  id: string;
  employeeName: string;
  rosterDate: string;
  shiftName?: string | null;
  isWeekOff: boolean;
};

export type LookupValueRow = {
  id: string;
  categoryId: string;
  categoryName: string;
  code: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
};

export type WorkplaceReport = {
  employees: number;
  pendingExpenses: number;
  openTickets: number;
  openJobs: number;
  activeSurveys: number;
  trainingPrograms: number;
};

const root = '/api/v1/workplace';

export type LoanRow = {
  id: string;
  employeeName: string;
  loanType: string;
  principalAmount: number;
  monthlyInstallment: number;
  outstandingBalance: number;
  tenureMonths: number;
  status: string;
  startDate: string;
};

export type TaxRow = {
  id: string;
  financialYear: string;
  regimeType: string;
  declaredAmount: number;
  approvedAmount?: number | null;
  status: string;
  proofSubmitted: boolean;
};

export type OvertimeRow = {
  id: string;
  employeeName: string;
  attendanceDate: string;
  requestedHours: number;
  approvedHours?: number | null;
  reason: string;
  status: string;
};

export type NamedRow = { id: string; [key: string]: unknown };

export const workplaceApi = {
  lookups: () => apiGet<{
    expenseCategories: WorkplaceOption[];
    lookupCategories: WorkplaceOption[];
    employees: WorkplaceOption[];
    shifts: WorkplaceOption[];
    departments: WorkplaceOption[];
    branches: WorkplaceOption[];
    expenseStatuses: string[];
    ticketPriorities: string[];
    ticketStatuses: string[];
  }>(`${root}/lookups`),
  expenses: (approvals = false) =>
    apiGet<PagedResult<ExpenseClaimRow>>(`${root}/expenses`, { params: { approvals } }),
  createExpense: (body: { categoryId: string; expenseDate: string; amount: number; description?: string }) =>
    apiPost<ExpenseClaimRow>(`${root}/expenses`, body),
  approveExpense: (id: string, approvedAmount?: number) =>
    apiPost<ExpenseClaimRow>(`${root}/expenses/${id}/approve`, { approvedAmount }),
  rejectExpense: (id: string, reason: string) =>
    apiPost<ExpenseClaimRow>(`${root}/expenses/${id}/reject`, { reason }),
  goals: (team = false) => apiGet<PagedResult<GoalRow>>(`${root}/goals`, { params: { team } }),
  saveGoal: (id: string | null, body: object) =>
    id ? apiPut<GoalRow>(`${root}/goals/${id}`, body) : apiPost<GoalRow>(`${root}/goals`, body),
  training: () => apiGet<PagedResult<TrainingRow>>(`${root}/training`),
  createTraining: (body: object) => apiPost<TrainingRow>(`${root}/training`, body),
  enroll: (id: string) => apiPost<TrainingRow>(`${root}/training/${id}/enroll`),
  tickets: (all = false) => apiGet<PagedResult<TicketRow>>(`${root}/tickets`, { params: { all } }),
  createTicket: (body: object) => apiPost<TicketRow>(`${root}/tickets`, body),
  commentTicket: (id: string, text: string) => apiPost<TicketRow>(`${root}/tickets/${id}/comment`, { text }),
  setTicketStatus: (id: string, status: string) =>
    apiPost<TicketRow>(`${root}/tickets/${id}/status`, { status }),
  surveys: () => apiGet<PagedResult<SurveyRow>>(`${root}/surveys`),
  createSurvey: (body: object) => apiPost<SurveyRow>(`${root}/surveys`, body),
  respondSurvey: (id: string) => apiPost<SurveyRow>(`${root}/surveys/${id}/respond`, {}),
  announcements: (params?: {
    publishedOnly?: boolean;
    searchTerm?: string;
    status?: string;
    audience?: string;
    pageNumber?: number;
    pageSize?: number;
  }) => apiGet<AnnouncementsList>(`${root}/announcements`, { params }),
  announcement: (id: string) => apiGet<AnnouncementRow>(`${root}/announcements/${id}`),
  saveAnnouncement: (id: string | null, body: AnnouncementWrite) =>
    id
      ? apiPut<AnnouncementRow>(`${root}/announcements/${id}`, body)
      : apiPost<AnnouncementRow>(`${root}/announcements`, body),
  deleteAnnouncement: (id: string) => apiDelete(`${root}/announcements/${id}`),
  jobs: () => apiGet<PagedResult<JobRow>>(`${root}/jobs`),
  createJob: (body: object) => apiPost<JobRow>(`${root}/jobs`, body),
  candidates: () => apiGet<PagedResult<CandidateRow>>(`${root}/candidates`),
  createCandidate: (body: object) => apiPost<CandidateRow>(`${root}/candidates`, body),
  rosters: () => apiGet<PagedResult<RosterRow>>(`${root}/rosters`),
  saveRoster: (body: object) => apiPost<RosterRow>(`${root}/rosters`, body),
  lookupValues: (categoryId?: string) =>
    apiGet<PagedResult<LookupValueRow>>(`${root}/lookup-values`, { params: { categoryId } }),
  saveLookupValue: (id: string | null, body: object) =>
    id
      ? apiPut<LookupValueRow>(`${root}/lookup-values/${id}`, body)
      : apiPost<LookupValueRow>(`${root}/lookup-values`, body),
  reports: () => apiGet<WorkplaceReport>(`${root}/reports`),
  loans: (approvals = false) => apiGet<PagedResult<LoanRow>>(`${root}/loans`, { params: { approvals } }),
  createLoan: (body: object) => apiPost<LoanRow>(`${root}/loans`, body),
  approveLoan: (id: string) => apiPost<LoanRow>(`${root}/loans/${id}/approve`, {}),
  rejectLoan: (id: string, reason: string) => apiPost<LoanRow>(`${root}/loans/${id}/reject`, { reason }),
  taxDeclarations: () => apiGet<PagedResult<TaxRow>>(`${root}/tax-declarations`),
  saveTax: (body: object) => apiPost<TaxRow>(`${root}/tax-declarations`, body),
  approveTax: (id: string, approvedAmount?: number | null) =>
    apiPost<TaxRow>(`${root}/tax-declarations/${id}/approve`, { approvedAmount: approvedAmount ?? null }),
  overtime: (approvals = false) => apiGet<PagedResult<OvertimeRow>>(`${root}/overtime`, { params: { approvals } }),
  createOvertime: (body: object) => apiPost<OvertimeRow>(`${root}/overtime`, body),
  approveOvertime: (id: string) => apiPost<OvertimeRow>(`${root}/overtime/${id}/approve`, {}),
  rejectOvertime: (id: string, reason: string) => apiPost<OvertimeRow>(`${root}/overtime/${id}/reject`, { reason }),
  incentives: (approvals = false) => apiGet<PagedResult<NamedRow>>(`${root}/incentives`, { params: { approvals } }),
  approveIncentive: (id: string) => apiPost<NamedRow>(`${root}/incentives/${id}/approve`, {}),
  rejectIncentive: (id: string, reason: string) => apiPost<NamedRow>(`${root}/incentives/${id}/reject`, { reason }),
  interviews: () => apiGet<PagedResult<NamedRow>>(`${root}/interviews`),
  createInterview: (body: object) => apiPost<NamedRow>(`${root}/interviews`, body),
  offers: () => apiGet<PagedResult<NamedRow>>(`${root}/offers`),
  createOffer: (body: object) => apiPost<NamedRow>(`${root}/offers`, body),
  candidateDocuments: () => apiGet<PagedResult<NamedRow>>(`${root}/candidate-documents`),
  createCandidateDocument: (body: object) => apiPost<NamedRow>(`${root}/candidate-documents`, body),
  knowledgeBase: () => apiGet<PagedResult<NamedRow>>(`${root}/knowledge-base`),
  saveKnowledge: (body: object) => apiPost<NamedRow>(`${root}/knowledge-base`, body),
  appraisals: (team = false) => apiGet<PagedResult<NamedRow>>(`${root}/appraisals`, { params: { team } }),
  saveAppraisal: (body: object) => apiPost<NamedRow>(`${root}/appraisals`, body),
  smsTemplates: () => apiGet<PagedResult<NamedRow>>(`${root}/sms-templates`),
  saveSms: (body: object) => apiPost<NamedRow>(`${root}/sms-templates`, body),
  assignTraining: (id: string, employeeId: string) => apiPost<NamedRow>(`${root}/training/${id}/assign`, { employeeId }),
  surveyResults: () => apiGet<PagedResult<NamedRow>>(`${root}/survey-results`),
  helpdeskReports: () => apiGet<{ open: number; inProgress: number; resolved: number; closed: number }>(`${root}/helpdesk-reports`),
  payrollPolicies: () => apiGet<PagedResult<NamedRow>>(`${root}/payroll-policies`),
  savePayrollPolicy: (body: object) => apiPost<NamedRow>(`${root}/payroll-policies`, body),
  statutoryRules: () => apiGet<PagedResult<NamedRow>>(`${root}/statutory-rules`),
  saveStatutoryRule: (body: object) => apiPost<NamedRow>(`${root}/statutory-rules`, body),
  biometricDevices: () => apiGet<PagedResult<NamedRow>>(`${root}/biometric-devices`),
  saveBiometricDevice: (body: object) => apiPost<NamedRow>(`${root}/biometric-devices`, body),
  approvalWorkflows: () => apiGet<PagedResult<NamedRow>>(`${root}/approval-workflows`),
  saveApprovalWorkflow: (body: object) => apiPost<NamedRow>(`${root}/approval-workflows`, body),
  integrations: () => apiGet<PagedResult<NamedRow>>(`${root}/integrations`),
  saveIntegration: (body: object) => apiPost<NamedRow>(`${root}/integrations`, body),
  payrollProfiles: () => apiGet<PagedResult<NamedRow>>(`${root}/payroll-profiles`),
  payrollSecurity: () => apiGet<{ configured: boolean; lastModified?: string | null }>(`${root}/payroll-security`),
  workCalendars: () => apiGet<PagedResult<NamedRow>>(`${root}/work-calendars`),
  saveWorkCalendar: (body: object) => apiPost<NamedRow>(`${root}/work-calendars`, body),
  payComponents: (type?: string) =>
    apiGet<PagedResult<NamedRow>>(`${root}/pay-components`, { params: { type } }),
  savePayComponent: (body: object) => apiPost<NamedRow>(`${root}/pay-components`, body),
};

export const workplaceKeys = {
  all: ['workplace'] as const,
};
