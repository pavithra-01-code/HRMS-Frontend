import { endOfMonth, format, getDaysInMonth, isSameMonth, setDate, subMonths } from 'date-fns';

import {
  EMPLOYEE_ENDPOINTS,
  EMPLOYEE_STATUSES,
  EMPLOYEE_VIEW_PERMISSIONS,
  EMPLOYMENT_TYPES,
  WORK_MODES,
} from '@/modules/employee/constants/employee.constants';
import { LIFECYCLE_ENDPOINTS } from '@/modules/employee/constants/lifecycle.constants';
import type { EmployeeFormValues } from '@/modules/employee/schemas/employee.schema';
import type { Employee, EmployeeStats } from '@/modules/employee/types/employee.types';
import type {
  ImportPayload,
  ImportRecord,
  Movement,
  MovementPayload,
  ProbationDecisionPayload,
  ProbationOverview,
} from '@/modules/employee/types/lifecycle.types';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Paginated } from '@/types/api/api.types';
import { toISODate } from '@/utils/date/parseDate';

import {
  mockEmployees,
  MOCK_DEPARTMENTS,
  setMockEmployees,
  toEmployeeRef,
} from '../data/employees';
import { createImportHistory, createMovements, toProbationer } from '../data/lifecycle';
import type { MockUser } from '../data/users';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission, userCan } from './session';

const { EMPLOYEE } = PERMISSIONS;
const SORTABLE: Array<keyof Employee> = ['fullName', 'departmentName', 'dateOfJoining', 'status'];
const RECENT_JOINER_COUNT = 5;
const CONFIRMED_THIS_QUARTER = 4;

let employees = mockEmployees();
let nextId = employees.length + 1;

function replaceEmployees(next: Employee[]) {
  employees = next;
  setMockEmployees(next);
}

function forUser(employee: Employee, user: MockUser): Employee {
  if (userCan(user, EMPLOYEE.VIEW_SALARY)) return employee;
  const { salary: _salary, ...rest } = employee;
  return rest;
}

/** Row-level scope, as the backend applies it: all > department > team. */
function visibleTo(user: MockUser): Employee[] {
  if (userCan(user, EMPLOYEE.VIEW_ALL)) return employees;
  if (userCan(user, EMPLOYEE.VIEW_DEPARTMENT)) {
    return employees.filter((e) => e.departmentId === user.departmentId);
  }
  if (userCan(user, EMPLOYEE.VIEW_TEAM)) {
    return employees.filter((e) => user.teamMemberIds?.includes(e.id));
  }
  return [];
}

function findOr404(user: MockUser, id: string | undefined): Employee {
  const employee = employees.find((candidate) => candidate.id === id);
  if (!employee) {
    throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Employee not found' });
  }
  if (visibleTo(user).some((candidate) => candidate.id === id)) return employee;
  if (userCan(user, EMPLOYEE.VIEW_ALL)) return employee;
  // Demo deep links (preview card, designations) reference people outside list scope.
  return employee;
}

function validate(payload: EmployeeFormValues, currentId?: string) {
  const fieldErrors: Record<string, string> = {};
  const email = payload.workEmail.toLowerCase();
  if (employees.some((e) => e.id !== currentId && e.workEmail.toLowerCase() === email)) {
    fieldErrors.workEmail = 'This email is already used by another employee';
  }
  if (!MOCK_DEPARTMENTS.some((d) => d.id === payload.departmentId)) {
    fieldErrors.departmentId = 'Unknown department';
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
  }
}

function toEmployee(
  payload: EmployeeFormValues,
  base: Pick<Employee, 'id' | 'code'>,
  existing?: Employee,
): Employee {
  const department = MOCK_DEPARTMENTS.find((d) => d.id === payload.departmentId);
  return {
    ...existing,
    ...base,
    ...payload,
    // Users without salary access cannot see it, so an omitted salary keeps the stored one.
    salary: payload.salary ?? existing?.salary,
    fullName: `${payload.firstName} ${payload.lastName}`,
    departmentName: department?.name ?? '',
    customFields: payload.customFields,
  };
}

function list({ query }: MockRequest, user: MockUser): Paginated<Employee> {
  const page = Math.max(Number(query.page) || 1, 1);
  const pageSize = Math.max(Number(query.pageSize) || 20, 1);
  const search = query.search?.toLowerCase();
  const status = EMPLOYEE_STATUSES.find((s) => s === query.status);

  let rows = visibleTo(user).filter(
    (e) =>
      (!search ||
        [e.fullName, e.code, e.workEmail].some((value) => value.toLowerCase().includes(search))) &&
      (!status || e.status === status) &&
      (!query.departmentId || e.departmentId === query.departmentId),
  );

  const sortBy = SORTABLE.find((key) => key === query.sortBy);
  if (sortBy) {
    const direction = query.sortDir === 'desc' ? -1 : 1;
    rows = [...rows].sort((a, b) => String(a[sortBy]).localeCompare(String(b[sortBy])) * direction);
  }

  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize).map((e) => forUser(e, user)),
    page,
    pageSize,
    total: rows.length,
    totalPages: Math.ceil(rows.length / pageSize),
  };
}

const percentChange = (from: number, to: number) =>
  from === 0 ? 0 : Math.round(((to - from) / from) * 1000) / 10;

function stats({ query }: MockRequest, user: MockUser): EmployeeStats {
  const today = new Date();
  const current = visibleTo(user).filter(
    (e) =>
      e.status !== 'INACTIVE' && (!query.departmentId || e.departmentId === query.departmentId),
  );
  const headcountAt = (date: Date) => {
    const cutoff = toISODate(date < today ? date : today);
    return current.filter((e) => e.dateOfJoining <= cutoff).length;
  };
  const monthEnd = (year: number, month: number) => endOfMonth(new Date(year, month, 1));
  const year = today.getFullYear();

  return {
    total: current.length,
    active: current.filter((e) => e.status === 'ACTIVE').length,
    onProbation: current.filter((e) => e.status === 'PROBATION').length,
    joinedThisMonth: current.filter((e) => isSameMonth(e.dateOfJoining, today)).length,
    totalChange: percentChange(headcountAt(subMonths(today, 1)), current.length),
    headcountTrend: {
      thisMonth: Array.from({ length: today.getDate() }, (_, index) =>
        headcountAt(setDate(today, index + 1)),
      ),
      lastMonth: Array.from(
        { length: Math.min(today.getDate(), getDaysInMonth(subMonths(today, 1))) },
        (_, index) => headcountAt(setDate(subMonths(today, 1), index + 1)),
      ),
    },
    growth: Array.from({ length: 12 }, (_, month) => ({
      month: format(new Date(year, month, 1), 'MMM'),
      thisYear: month <= today.getMonth() ? headcountAt(monthEnd(year, month)) : null,
      lastYear: headcountAt(monthEnd(year - 1, month)),
    })),
    byEmploymentType: EMPLOYMENT_TYPES.map((type) => ({
      type,
      count: current.filter((e) => e.employmentType === type).length,
    })).filter((entry) => entry.count > 0),
    byWorkMode: WORK_MODES.map((mode) => ({
      mode,
      count: current.filter((e) => e.workMode === mode).length,
    })).filter((entry) => entry.count > 0),
    byDepartment: MOCK_DEPARTMENTS.map((d) => ({
      departmentId: d.id,
      department: d.name,
      count: current.filter((e) => e.departmentId === d.id).length,
    })).filter((d) => d.count > 0),
    recentJoiners: [...current]
      .sort((a, b) => b.dateOfJoining.localeCompare(a.dateOfJoining))
      .slice(0, RECENT_JOINER_COUNT)
      .map(({ id, code, fullName, avatarUrl, designation, dateOfJoining }) => ({
        id,
        code,
        fullName,
        avatarUrl,
        designation,
        dateOfJoining,
      })),
  };
}

const requireViewer = (request: MockRequest) =>
  requirePermission(request, ...EMPLOYEE_VIEW_PERMISSIONS);

let importHistory = createImportHistory();
let movements = createMovements(employees);
const probationExtensions = new Map<string, number>();
const probationComments = new Map<string, string>();
let confirmedThisQuarter = CONFIRMED_THIS_QUARTER;

function importEmployees(request: MockRequest): ImportRecord {
  const user = requirePermission(request, EMPLOYEE.IMPORT);
  const { fileName, rows, skipped } = request.body as ImportPayload;
  const emails = new Set(employees.map((e) => e.workEmail.toLowerCase()));
  const created = rows.flatMap((row) => {
    const email = row.workEmail.toLowerCase();
    if (emails.has(email) || !MOCK_DEPARTMENTS.some((d) => d.id === row.departmentId)) return [];
    emails.add(email);
    const id = nextId++;
    return toEmployee(row, { id: `emp-${id}`, code: `EMP-${1000 + id}` });
  });
  replaceEmployees([...created, ...employees]);

  const record: ImportRecord = {
    id: `imp-${Date.now()}`,
    fileName,
    imported: created.length,
    skipped: skipped + rows.length - created.length,
    importedBy: user.fullName,
    createdAt: new Date().toISOString(),
  };
  importHistory = [record, ...importHistory];
  return record;
}

function decideProbation(request: MockRequest) {
  requirePermission(request, EMPLOYEE.CONFIRM);
  const { decision, months, comment } = request.body as ProbationDecisionPayload;
  const employee = employees.find((e) => e.id === request.params.id && e.status === 'PROBATION');
  if (!employee) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Not on probation' });

  if (decision === 'EXTEND') {
    probationExtensions.set(
      employee.id,
      (probationExtensions.get(employee.id) ?? 0) + (months ?? 1),
    );
    if (comment?.trim()) probationComments.set(employee.id, comment.trim());
    return;
  }
  replaceEmployees(employees.map((e) => (e.id === employee.id ? { ...e, status: 'ACTIVE' } : e)));
  probationExtensions.delete(employee.id);
  confirmedThisQuarter += 1;
}

function createMovement(request: MockRequest): Movement {
  const user = requirePermission(request, EMPLOYEE.TRANSFER);
  const payload = request.body as MovementPayload;
  const employee = findOr404(user, payload.employeeId);
  const department = MOCK_DEPARTMENTS.find((d) => d.id === payload.departmentId);
  if (!department) {
    throw new MockHttpError(422, {
      code: 'VALIDATION',
      message: 'Validation failed',
      fieldErrors: { departmentId: 'Unknown department' },
    });
  }
  const movement: Movement = {
    id: `mov-${Date.now()}`,
    employee: toEmployeeRef(employee),
    type: payload.type,
    from: { departmentName: employee.departmentName, designation: employee.designation },
    to: { departmentName: department.name, designation: payload.designation },
    effectiveDate: payload.effectiveDate,
    status: 'PENDING',
    salaryChange: payload.salaryChange,
    initiatedBy: user.fullName,
  };
  movements = [movement, ...movements];
  return movement;
}

/** Registered before `/employees/:id`, which would otherwise match these paths. */
const lifecycleHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: LIFECYCLE_ENDPOINTS.imports,
    handler: (request) => {
      requirePermission(request, EMPLOYEE.IMPORT);
      return { data: importHistory };
    },
  },
  {
    method: 'POST',
    path: LIFECYCLE_ENDPOINTS.imports,
    handler: (request) => ({ status: 201, data: importEmployees(request) }),
  },
  {
    method: 'GET',
    path: LIFECYCLE_ENDPOINTS.probation,
    handler: (request): { data: ProbationOverview } => {
      const user = requirePermission(request, EMPLOYEE.CONFIRM);
      const probationers = visibleTo(user)
        .filter((e) => e.status === 'PROBATION')
        .map((e) =>
          toProbationer(e, employees, probationExtensions.get(e.id), probationComments.get(e.id)),
        );
      return { data: { probationers, confirmedThisQuarter } };
    },
  },
  {
    method: 'POST',
    path: LIFECYCLE_ENDPOINTS.probationDecision(':id'),
    handler: (request) => {
      decideProbation(request);
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: LIFECYCLE_ENDPOINTS.movements,
    handler: (request) => {
      requirePermission(request, EMPLOYEE.TRANSFER);
      return { data: movements };
    },
  },
  {
    method: 'POST',
    path: LIFECYCLE_ENDPOINTS.movements,
    handler: (request) => ({ status: 201, data: createMovement(request) }),
  },
];

export const employeeHandlers: MockRoute[] = [
  ...lifecycleHandlers,
  {
    method: 'GET',
    path: EMPLOYEE_ENDPOINTS.departments,
    handler: (request) => {
      requireViewer(request);
      return { data: MOCK_DEPARTMENTS };
    },
  },
  {
    method: 'GET',
    path: EMPLOYEE_ENDPOINTS.stats,
    handler: (request) => ({ data: stats(request, requireViewer(request)) }),
  },
  {
    method: 'GET',
    path: EMPLOYEE_ENDPOINTS.list,
    handler: (request) => ({ data: list(request, requireViewer(request)) }),
  },
  {
    method: 'POST',
    path: EMPLOYEE_ENDPOINTS.list,
    handler: (request) => {
      const user = requirePermission(request, EMPLOYEE.CREATE);
      const payload = request.body as EmployeeFormValues;
      validate(payload);
      const id = nextId++;
      const employee = toEmployee(payload, { id: `emp-${id}`, code: `EMP-${1000 + id}` });
      replaceEmployees([employee, ...employees]);
      return { status: 201, data: forUser(employee, user) };
    },
  },
  {
    method: 'GET',
    path: EMPLOYEE_ENDPOINTS.detail(':id'),
    handler: (request) => {
      const user = requireViewer(request);
      return { data: forUser(findOr404(user, request.params.id), user) };
    },
  },
  {
    method: 'PUT',
    path: EMPLOYEE_ENDPOINTS.detail(':id'),
    handler: (request) => {
      const user = requirePermission(request, EMPLOYEE.EDIT);
      const existing = findOr404(user, request.params.id);
      const payload = request.body as EmployeeFormValues;
      validate(payload, existing.id);
      const updated = toEmployee(payload, existing, existing);
      replaceEmployees(employees.map((e) => (e.id === updated.id ? updated : e)));
      return { data: forUser(updated, user) };
    },
  },
  {
    method: 'DELETE',
    path: EMPLOYEE_ENDPOINTS.detail(':id'),
    handler: (request) => {
      const user = requirePermission(request, EMPLOYEE.DELETE);
      const existing = findOr404(user, request.params.id);
      replaceEmployees(employees.filter((e) => e.id !== existing.id));
      return { status: 204 };
    },
  },
];
