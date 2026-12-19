import type { Paginated } from '@/types/api/api.types';
import type { ID } from '@/types/common/common.types';
import {
  employeesApi,
  type DirectoryInsights,
  type DirectoryLookups,
  type EmployeeDetail,
  type EmployeeListItem,
  type SaveEmployee,
  emptyDirectoryQuery,
} from '@/services/hrms/employees';

import type { EmployeeFormValues } from '../schemas/employee.schema';
import type {
  Department,
  Employee,
  EmployeeListParams,
  EmployeeStats,
  EmployeeStatsParams,
} from '../types/employee.types';
import type { EmployeeStatus, EmploymentType } from '../constants/employee.constants';

function mapStatus(raw: string): EmployeeStatus {
  const key = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (key.includes('PROBATION')) return 'PROBATION';
  if (key.includes('LEAVE')) return 'ON_LEAVE';
  if (key.includes('INACTIVE') || key.includes('EXIT') || key.includes('TERMINAT')) return 'INACTIVE';
  return 'ACTIVE';
}

function mapEmploymentType(raw: string | undefined): EmploymentType {
  const key = (raw ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (key.includes('PART')) return 'PART_TIME';
  if (key.includes('CONTRACT')) return 'CONTRACT';
  if (key.includes('INTERN')) return 'INTERN';
  return 'FULL_TIME';
}

function mapListItem(row: EmployeeListItem): Employee {
  return {
    id: row.id,
    code: row.employeeCode,
    firstName: row.fullName.split(/\s+/)[0] ?? row.fullName,
    lastName: row.fullName.split(/\s+/).slice(1).join(' ') || '',
    fullName: row.fullName,
    workEmail: row.officialEmail,
    departmentId: row.department || row.id,
    departmentName: row.department,
    designation: row.designation,
    employmentType: mapEmploymentType(row.employmentType),
    status: mapStatus(row.employmentStatus),
    dateOfJoining: row.joinDate?.slice(0, 10) ?? '',
    customFields: {
      organization: row.organization,
      location: row.location,
      initials: row.initials,
      isActive: row.isActive,
    },
  };
}

function mapDetail(row: EmployeeDetail): Employee {
  return {
    id: row.id,
    code: row.employeeCode,
    firstName: row.firstName,
    lastName: row.lastName,
    fullName: row.fullName,
    workEmail: row.officialEmail,
    personalEmail: row.personalEmail ?? undefined,
    phone: row.phone ?? undefined,
    departmentId: row.departmentId,
    departmentName: row.department,
    designation: row.designation,
    employmentType: mapEmploymentType(row.employmentType),
    status: mapStatus(row.employmentStatus),
    dateOfJoining: row.joinDate?.slice(0, 10) ?? '',
    bloodGroup: row.bloodGroup ?? undefined,
    customFields: {
      organizationId: row.organizationId,
      // Prefer legal entity for display; keep company name separately for edit company scoping.
      organization: row.legalEntityName || row.organization,
      companyName: row.organization,
      countryRegionId: row.countryRegionId,
      countryRegionName: row.countryRegionName,
      legalEntityId: row.legalEntityId,
      legalEntityName: row.legalEntityName,
      designationId: row.designationId,
      locationId: row.locationId,
      location: row.location,
      reportingManagerId: row.reportingManagerId,
      reportingManagerName: row.reportingManagerName,
      shiftId: row.shiftId,
      shift: row.shift,
      confirmationDate: row.confirmationDate,
      probationEndDate: row.probationEndDate,
      isActive: row.isActive,
      gender: row.gender,
    },
  };
}

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

const EMPLOYMENT_TYPE_API: Record<string, string> = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  CONTRACT: 'Contract',
  INTERN: 'Intern',
};

const STATUS_API: Record<string, string> = {
  ACTIVE: 'Active',
  PROBATION: 'Probation',
  ON_LEAVE: 'OnLeave',
  INACTIVE: 'Inactive',
};

function asGuid(value: unknown): string {
  const text = String(value ?? '').trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)
    ? text
    : EMPTY_GUID;
}

function asGuidOrNull(value: unknown): string | null {
  const guid = asGuid(value);
  return guid === EMPTY_GUID ? null : guid;
}

function toSaveDto(payload: EmployeeFormValues): SaveEmployee {
  const custom = (payload as EmployeeFormValues & { customFields?: Record<string, unknown> })
    .customFields;
  const legalEntityId = asGuidOrNull(payload.legalEntityId);
  const companyOrganizationId = asGuid(payload.companyOrganizationId);
  const regionOrganizationId = asGuidOrNull(
    payload.companyOrganizationId ? payload.organizationId : null,
  );
  const bloodGroup =
    payload.bloodGroup === 'Other'
      ? String(payload.bloodGroupOther ?? '').trim() || 'Other'
      : payload.bloodGroup?.trim() || null;

  // When LE is set, organizationId must be the tenant company (not the country region guid).
  const organizationId =
    legalEntityId && companyOrganizationId !== EMPTY_GUID
      ? companyOrganizationId
      : asGuid(payload.companyOrganizationId || payload.organizationId || custom?.organizationId);

  return {
    firstName: payload.firstName,
    lastName: payload.lastName,
    officialEmail: payload.workEmail,
    personalEmail: payload.personalEmail ?? null,
    phone: payload.phone ?? null,
    organizationId,
    departmentId: asGuid(payload.departmentId ?? custom?.departmentId),
    designationId: asGuid(payload.designationId ?? custom?.designationId),
    locationId: asGuid(payload.locationId ?? custom?.locationId),
    reportingManagerId: asGuidOrNull(payload.reportingManagerId ?? custom?.reportingManagerId),
    shiftId: asGuid(payload.shiftId ?? custom?.shiftId),
    joinDate: payload.dateOfJoining,
    employmentType: EMPLOYMENT_TYPE_API[payload.employmentType] ?? payload.employmentType,
    employmentStatus: STATUS_API[payload.status] ?? payload.status,
    isActive: payload.status !== 'INACTIVE',
    password: payload.password?.replace(/\s/g, '') || null,
    roleId: payload.roleId?.trim() || null,
    confirmationDate: custom?.confirmationDate ? String(custom.confirmationDate) : null,
    probationEndDate: custom?.probationEndDate ? String(custom.probationEndDate) : null,
    legalEntityId,
    countryRegionId: legalEntityId ? regionOrganizationId : null,
    bloodGroup,
  };
}

function mapInsights(insights: DirectoryInsights): EmployeeStats {
  const totalCard = insights.kpis.find((k) => /total|headcount/i.test(k.key) || /total/i.test(k.label));
  const probationCard = insights.kpis.find((k) => /probation/i.test(k.key) || /probation/i.test(k.label));
  const activeCard = insights.kpis.find((k) => /active/i.test(k.key) || /active/i.test(k.label));
  const joinedCard = insights.kpis.find((k) => /join/i.test(k.key) || /join/i.test(k.label));

  return {
    total: totalCard?.value ?? insights.kpis[0]?.value ?? 0,
    active: activeCard?.value ?? 0,
    onProbation: probationCard?.value ?? 0,
    joinedThisMonth: joinedCard?.value ?? 0,
    totalChange: Number.parseFloat(String(totalCard?.trend ?? '0').replace(/[^\d.-]/g, '')) || 0,
    headcountTrend: { thisMonth: [], lastMonth: [] },
    growth: insights.growth.map((g) => ({
      month: String(g.year),
      thisYear: g.headcount,
      lastYear: 0,
    })),
    byDepartment: insights.departments.map((d, index) => ({
      departmentId: String(index),
      department: d.name,
      count: d.count,
    })),
    byEmploymentType: [],
    byWorkMode: [],
    recentJoiners: [],
  };
}

export const employeeService = {
  list: async (params: EmployeeListParams): Promise<Paginated<Employee>> => {
    const page = await employeesApi.list({
      ...emptyDirectoryQuery(),
      pageNumber: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      search: params.search ?? '',
      departments: params.departmentId ? [String(params.departmentId)] : [],
      statuses: params.status ? [params.status] : [],
    });
    return {
      items: page.items.map(mapListItem),
      total: page.totalCount,
      page: page.pageNumber,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
    };
  },

  getById: async (id: ID): Promise<Employee> => mapDetail(await employeesApi.get(String(id))),

  create: async (payload: EmployeeFormValues): Promise<Employee> =>
    mapDetail(await employeesApi.create(toSaveDto(payload))),

  update: async (id: ID, payload: EmployeeFormValues): Promise<Employee> =>
    mapDetail(await employeesApi.update(String(id), toSaveDto(payload))),

  remove: async (id: ID): Promise<void> => {
    await employeesApi.remove(String(id));
  },

  stats: async (_params: EmployeeStatsParams = {}): Promise<EmployeeStats> =>
    mapInsights(await employeesApi.insights(emptyDirectoryQuery())),

  departments: async (): Promise<Department[]> => {
    const lookups: DirectoryLookups = await employeesApi.lookups();
    return lookups.departments.map((d) => ({ id: d.id, name: d.name }));
  },

  /** Escape hatch for org-chart and import flows that need the production API shape. */
  raw: employeesApi,
};
