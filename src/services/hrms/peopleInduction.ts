import { apiDelete, apiGet, apiPost, apiPostForm, apiPut } from './client';

export type InductionLookup = { id: string; name: string; extra?: string | null };

export type InductionLookups = {
  employees: InductionLookup[];
  owners: InductionLookup[];
  departments: InductionLookup[];
  designations: InductionLookup[];
  templates: InductionLookup[];
  employmentTypes: string[];
  taskTypes: string[];
  categories: string[];
  roles: string[];
  linkedModules: string[];
  checklistStatuses: string[];
  itemStatuses: string[];
  reportTypes: string[];
};

export type InductionAccess = {
  canCreate: boolean;
  canManageTemplates: boolean;
  canManageItems: boolean;
  canComplete: boolean;
  canCancel: boolean;
  canReopen: boolean;
  canViewReports: boolean;
  canExport: boolean;
};

export type InductionKpis = {
  totalActive: number;
  inProgress: number;
  waitingForVerification: number;
  overdue: number;
  mandatoryPending: number;
  completed: number;
  completedThisMonth: number;
};

export type InductionTemplateRow = {
  id: string;
  templateCode: string;
  templateName: string;
  eventType: string;
  programLabel: string;
  scope: string;
  employmentType?: string | null;
  itemCount: number;
  mandatoryItemCount: number;
  isDefault: boolean;
  isActive: boolean;
};

export type InductionTemplateTask = {
  id: string;
  itemCode: string;
  taskName: string;
  description?: string | null;
  stage: string;
  taskType: string;
  category: string;
  assignedRole: string;
  dueOffsetDays: number;
  sortOrder: number;
  isMandatory: boolean;
  requiresEvidence: boolean;
  requiresVerification: boolean;
  linkedModule?: string | null;
};

export type InductionTemplateDetail = {
  id: string;
  templateCode: string;
  templateName: string;
  description?: string | null;
  eventType: string;
  departmentId?: string | null;
  designationId?: string | null;
  employmentType?: string | null;
  isDefault: boolean;
  isActive: boolean;
  items: InductionTemplateTask[];
};

export type SaveInductionTemplate = {
  templateName: string;
  eventType: string;
  description?: string;
  departmentId?: string | null;
  designationId?: string | null;
  employmentType?: string | null;
  isDefault: boolean;
  isActive: boolean;
  items: Array<Omit<InductionTemplateTask, "id"> & { id?: string }>;
};

export type InductionListRow = {
  id: string;
  checklistNumber: string;
  eventType: string;
  programLabel: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  templateName?: string | null;
  startDate: string;
  dueDate?: string | null;
  status: string;
  totalItems: number;
  completedItems: number;
  mandatoryPendingCount: number;
  progressPercent: number;
  isOverdue: boolean;
  completedDate?: string | null;
  delayDays: number;
};

export type InductionStage = {
  key: string;
  label: string;
  index: number;
  resolved: number;
  total: number;
  state: string;
  percent: number;
};

export type InductionItem = {
  id: string;
  itemCode: string;
  taskName: string;
  description?: string | null;
  stage: string;
  stageLabel: string;
  taskType: string;
  category: string;
  assignedRole: string;
  assignedToUserId?: string | null;
  assignedName?: string | null;
  dueDate?: string | null;
  status: string;
  displayStatus: string;
  priority: string;
  isMandatory: boolean;
  requiresEvidence: boolean;
  requiresVerification: boolean;
  verificationStatus: string;
  hasEvidence: boolean;
  canComplete: boolean;
  canVerify: boolean;
};

export type InductionHistory = {
  id: number;
  action: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  remarks?: string | null;
  actionDate: string;
  actorName?: string | null;
};

export type InductionDetail = InductionListRow & {
  designationName: string;
  remarks?: string | null;
  mandatoryDone: number;
  mandatoryTotal: number;
  canAddTask: boolean;
  canGenerate: boolean;
  canComplete: boolean;
  canCancel: boolean;
  canReopen: boolean;
  stages: InductionStage[];
  items: InductionItem[];
  history: InductionHistory[];
};

export type CreateInductionChecklist = {
  employeeId: string;
  eventType: string;
  templateId?: string | null;
  startDate: string;
  dueDate?: string | null;
  ownerUserId?: string | null;
  remarks?: string;
  generateItems: boolean;
};

export type InductionReportRow = {
  id?: string | null;
  checklistNumber: string;
  employeeOrGroup: string;
  departmentName: string;
  templateName?: string | null;
  status: string;
  dueDate?: string | null;
  completedDate?: string | null;
  progressPercent: number;
  delayDays: number;
};

export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };

const root = "/api/v1/induction-checklists";

function qs(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const peopleInductionApi = {
  access: () => apiGet<InductionAccess>(`${root}/access-context`),
  lookups: () => apiGet<InductionLookups>(`${root}/lookups`),
  kpis: () => apiGet<InductionKpis>(`${root}/dashboard/kpis`),
  templates: (filters: Record<string, string | undefined>) => apiGet<Paged<InductionTemplateRow>>(`${root}/templates/filter${qs({ pageNumber: "1", pageSize: "100", ...filters })}`),
  template: (id: string) => apiGet<InductionTemplateDetail>(`${root}/templates/${id}`),
  createTemplate: (body: SaveInductionTemplate) => apiPost<InductionTemplateDetail>(`${root}/templates`, body),
  updateTemplate: (id: string, body: SaveInductionTemplate) => apiPut<InductionTemplateDetail>(`${root}/templates/${id}`, body),
  deleteTemplate: (id: string) => apiDelete(`${root}/templates/${id}`),
  filter: (filters: Record<string, string | undefined>) => apiGet<Paged<InductionListRow>>(`${root}/filter${qs({ pageNumber: "1", pageSize: "100", ...filters })}`),
  reports: (filters: Record<string, string | undefined>) => apiGet<InductionReportRow[]>(`${root}/reports${qs(filters)}`),
  get: (id: string) => apiGet<InductionDetail>(`${root}/${id}`),
  create: (body: CreateInductionChecklist) => apiPost<InductionDetail>(root, body),
  complete: (id: string, remarks?: string) => apiPost<InductionDetail>(`${root}/${id}/complete`, { remarks }),
  cancel: (id: string, remarks: string) => apiPost<InductionDetail>(`${root}/${id}/cancel`, { remarks }),
  reopen: (id: string, remarks?: string) => apiPost<InductionDetail>(`${root}/${id}/reopen`, { remarks }),
  generate: (id: string) => apiPost<InductionDetail>(`${root}/${id}/generate-items`),
  addItem: (id: string, body: Record<string, unknown>) => apiPost<InductionDetail>(`${root}/${id}/items`, body),
  updateItem: (itemId: string, body: Record<string, unknown>) => apiPut<InductionDetail>(`${root}/items/${itemId}`, body),
  updateItemStatus: (itemId: string, status: string, remarks?: string, file?: File | null) => {
    const form = new FormData();
    form.set("status", status);
    if (remarks) form.set("remarks", remarks);
    if (file) form.set("file", file);
    return apiPostForm<InductionDetail>(`${root}/items/${itemId}/status`, form);
  },
  verify: (itemId: string, verificationStatus: string, remarks?: string) =>
    apiPost<InductionDetail>(`${root}/items/${itemId}/verify`, { verificationStatus, remarks })
};

export const peopleInductionKeys = {
  all: ["people-induction"] as const,
  lookups: ["people-induction", "lookups"] as const,
  kpis: ["people-induction", "kpis"] as const,
  templates: (filters: Record<string, string | undefined>) => ["people-induction", "templates", filters] as const,
  list: (section: string, filters: Record<string, string | undefined>) => ["people-induction", section, filters] as const,
  detail: (id: string) => ["people-induction", "detail", id] as const
};

export function codedLookupLabel(item: InductionLookup) {
  return item.extra ? `${item.extra} - ${item.name}` : item.name;
}

export function uniqueLookups(items: InductionLookup[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${(item.extra ?? "").toLowerCase()}|${item.name.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
