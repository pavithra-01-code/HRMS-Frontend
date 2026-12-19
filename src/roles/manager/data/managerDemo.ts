export interface ApprovalRow {
  id: string;
  name: string;
  code: string;
  team: string;
  location: string;
  submitted: string;
  request: string;
  detail: string;
  approvedBy: string;
  escalated?: boolean;
  impact: string;
  sla: string;
  slaTone: 'danger' | 'warning' | 'neutral';
  kind: 'Leave' | 'Expense' | 'Overtime' | 'Hiring' | 'Promotions';
}

export const APPROVALS: ApprovalRow[] = [];

export const SQUADS = [] as const;

export const HEAT: Record<string, number[]> = {};

export const HEAT_DAYS: string[] = [];

export interface DirectoryPerson {
  id: string;
  name: string;
  email: string;
  organization: string;
  department: string;
  designation: string;
  location: string;
  status: 'Active' | 'Resigned' | 'Notice Period' | 'Probation';
  squad: string;
  reportsTo: string;
  joined: string;
  phone: string;
}

export const DIRECTORY: DirectoryPerson[] = [];

export interface OvertimeRow {
  id: string;
  date: string;
  name: string;
  code: string;
  department: string;
  status: string;
  statusTone: 'success' | 'warning' | 'info' | 'danger';
  in: string;
  out: string;
  hours: string;
  ot: string;
  squad: string;
  location: string;
  reason: string;
  payout: string;
}

export const OVERTIME: OvertimeRow[] = [];
