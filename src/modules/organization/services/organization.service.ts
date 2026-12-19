import { employeesApi } from '@/services/hrms/employees';
import { organizationApi } from '@/services/hrms/organization';
import type { ID } from '@/types/common/common.types';

import type {
  EntitiesOverview,
  EntityPayload,
  LegalEntity,
  LocationPayload,
  LocationStatusPayload,
  WorkLocation,
} from '../types/entities.types';
import type {
  OrgChart,
  Position,
  PositionPayload,
  PositionsOverview,
} from '../types/organization.types';
import type {
  CompanyProfile,
  CompanyProfilePayload,
  DepartmentPayload,
  DepartmentStatusPayload,
  GradeBand,
  GradePayload,
  OrgDepartment,
  OrgSettingsOverview,
} from '../types/orgSettings.types';

/** Bridge the new UI contracts onto HRMS_OLD organization / org-chart APIs. */
export const organizationService = {
  chart: async (): Promise<OrgChart> => {
    const raw = await employeesApi.orgChart();
    const nodes = Array.isArray(raw) ? raw : [];
    return {
      people: nodes.map((node) => ({
        id: node.id,
        code: node.employeeCode,
        fullName: node.fullName,
        avatarUrl: undefined,
        designation: node.designation ?? '',
        departmentId: node.departmentId ?? '',
        departmentName: node.department ?? '',
        managerId: node.reportingManagerId || undefined,
        workEmail: '',
        location: node.organization ?? '',
        dateOfJoining: '',
      })),
    };
  },

  positions: async (): Promise<PositionsOverview> => {
    const page = await organizationApi.designations({
      pageNumber: '1',
      pageSize: '500',
    });
    const rows = page.items ?? [];
    return {
      positions: rows.map((row) => ({
        id: row.id,
        code: row.code ?? '',
        title: row.name,
        departmentId: row.companyId ?? '',
        departmentName: row.companyName ?? '',
        grade: row.isLead ? 'Lead' : '',
        location: '',
        budgeted: 1,
        holders: [],
        status: row.isActive ? 'FILLED' : 'FROZEN',
      })),
      grades: [...new Set(rows.filter((row) => row.isLead).map(() => 'Lead'))],
      locations: [],
    };
  },

  createPosition: async (payload: PositionPayload): Promise<Position> => {
    const body = payload as unknown as Record<string, unknown>;
    const created = await organizationApi.createDesignation({
      name: String(body.title ?? body.name ?? 'Role'),
      code: body.code ? String(body.code) : undefined,
      isLead: Boolean(body.isLead),
      isActive: true,
      companyId: body.departmentId ? String(body.departmentId) : undefined,
    });
    return created as unknown as Position;
  },

  entities: async (): Promise<EntitiesOverview> => {
    const page = await organizationApi.companies({
      pageNumber: '1',
      pageSize: '200',
    });
    return {
      entities: page.items ?? [],
      locations: [],
    } as unknown as EntitiesOverview;
  },

  createEntity: async (payload: EntityPayload): Promise<LegalEntity> => {
    const body = payload as unknown as Record<string, unknown>;
    return (await organizationApi.createCompany({
      code: String(body.code ?? 'ORG'),
      name: String(body.name ?? 'Company'),
      legalName: body.legalName ? String(body.legalName) : null,
      timeZoneId: String(body.timeZoneId ?? 'Asia/Kolkata'),
      currencyCode: String(body.currencyCode ?? 'INR'),
      fiscalYearStartMonth: Number(body.fiscalYearStartMonth ?? 4),
      isActive: true,
    } as never)) as unknown as LegalEntity;
  },

  updateEntity: async (id: ID, payload: EntityPayload): Promise<LegalEntity> => {
    const body = payload as unknown as Record<string, unknown>;
    return (await organizationApi.updateCompany(String(id), {
      code: String(body.code ?? 'ORG'),
      name: String(body.name ?? 'Company'),
      legalName: body.legalName ? String(body.legalName) : null,
      timeZoneId: String(body.timeZoneId ?? 'Asia/Kolkata'),
      currencyCode: String(body.currencyCode ?? 'INR'),
      fiscalYearStartMonth: Number(body.fiscalYearStartMonth ?? 4),
      isActive: true,
    } as never)) as unknown as LegalEntity;
  },

  createLocation: async (_payload: LocationPayload): Promise<WorkLocation> => {
    throw new Error('Work locations are managed via company profile fields in HRMS_OLD.');
  },

  setLocationStatus: async (
    _id: ID,
    _payload: LocationStatusPayload,
  ): Promise<WorkLocation> => {
    throw new Error('Work locations are managed via company profile fields in HRMS_OLD.');
  },

  settings: async (): Promise<OrgSettingsOverview> => {
    const [companies, departments, designations, lookups] = await Promise.all([
      organizationApi.companies({ pageNumber: '1', pageSize: '50' }),
      organizationApi.departments({ pageNumber: '1', pageSize: '500' }),
      organizationApi.designations({ pageNumber: '1', pageSize: '500' }),
      organizationApi.lookups(),
    ]);
    return {
      company: companies.items?.[0] as unknown as CompanyProfile,
      departments: (departments.items ?? []) as unknown as OrgDepartment[],
      grades: (designations.items ?? []) as unknown as GradeBand[],
      lookups,
    } as unknown as OrgSettingsOverview;
  },

  saveCompany: async (payload: CompanyProfilePayload): Promise<CompanyProfile> => {
    const body = payload as unknown as Record<string, unknown>;
    if (body.id) {
      return (await organizationApi.updateCompany(
        String(body.id),
        payload as never,
      )) as unknown as CompanyProfile;
    }
    return (await organizationApi.createCompany(payload as never)) as unknown as CompanyProfile;
  },

  createDepartment: async (payload: DepartmentPayload): Promise<OrgDepartment> =>
    (await organizationApi.createDepartment(payload as never)) as unknown as OrgDepartment,

  setDepartmentStatus: async (
    id: ID,
    payload: DepartmentStatusPayload,
  ): Promise<OrgDepartment> => {
    const current = await organizationApi.departments({
      pageNumber: '1',
      pageSize: '1000',
    });
    const row = current.items.find((item) => item.id === id);
    if (!row) throw new Error('Department not found');
    const body = payload as unknown as Record<string, unknown>;
    return (await organizationApi.updateDepartment(String(id), {
      companyId: row.companyId,
      code: row.code ?? undefined,
      name: row.name,
      isActive: Boolean(body.isActive ?? body.status === 'ACTIVE'),
    })) as unknown as OrgDepartment;
  },

  createGrade: async (payload: GradePayload): Promise<GradeBand> => {
    const body = payload as unknown as Record<string, unknown>;
    return (await organizationApi.createDesignation({
      name: String(body.name ?? body.title ?? 'Grade'),
      code: body.code ? String(body.code) : undefined,
      isLead: false,
      isActive: true,
    })) as unknown as GradeBand;
  },

  updateLocation: async (_id: ID, _payload: LocationPayload): Promise<WorkLocation> => {
    throw new Error('Work locations are managed via company profile fields in HRMS_OLD.');
  },

  updateDepartment: async (id: ID, payload: DepartmentPayload): Promise<OrgDepartment> =>
    (await organizationApi.updateDepartment(String(id), payload as never)) as unknown as OrgDepartment,

  updateGrade: async (id: ID, payload: GradePayload): Promise<GradeBand> => {
    const body = payload as unknown as Record<string, unknown>;
    return (await organizationApi.updateDesignation(String(id), {
      name: String(body.name ?? body.title ?? 'Grade'),
      code: body.code ? String(body.code) : undefined,
      isLead: false,
      isActive: true,
    })) as unknown as GradeBand;
  },

  raw: organizationApi,
};
