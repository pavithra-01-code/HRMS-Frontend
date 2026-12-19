import { apiGet, apiPostForm } from './client';

export type InductionStage = {
  key: string;
  label: string;
  number: number;
  resolved: number;
  total: number;
  state: string;
  percent: number;
};

export type InductionTask = {
  id: string;
  itemCode: string;
  taskName: string;
  stage: string;
  stageLabel: string;
  dueDate?: string | null;
  status: string;
  displayStatus: string;
  isMandatory: boolean;
  requiresEvidence: boolean;
  hasEvidence: boolean;
  isResolved: boolean;
  canUpdate: boolean;
};

export type MyInduction = {
  hasProgram: boolean;
  checklistNumber?: string | null;
  program: string;
  eventType: string;
  status: string;
  departmentName: string;
  designationName: string;
  dueDate?: string | null;
  mandatoryDone: number;
  mandatoryTotal: number;
  completedItems: number;
  totalItems: number;
  stageSummary: string;
  stages: InductionStage[];
  myTasks: InductionTask[];
  itemStatuses: string[];
};

const root = "/api/v1/me/induction";

export const inductionApi = {
  get: () => apiGet<MyInduction>(root),
  updateStatus: (id: string, status: string, remarks: string, file?: File | null) => {
    const form = new FormData();
    form.append("status", status);
    if (remarks) form.append("remarks", remarks);
    if (file) form.append("file", file);
    return apiPostForm<MyInduction>(`${root}/items/${id}/status`, form);
  }
};

export const inductionKeys = {
  all: ["my-induction"] as const
};
