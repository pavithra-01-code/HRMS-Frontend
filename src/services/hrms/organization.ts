import { apiDelete, apiGet, apiPost, apiPut } from './client';

export type OrgLookup = { id: string; name: string; extra?: string | null };
export type OrgLookups = { companies: OrgLookup[]; currencies: string[]; timeZones: string[]; months: string[] };
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };

export type CompanyProfile = {
  id: string;
  code: string;
  name: string;
  legalName?: string | null;
  registrationNo?: string | null;
  taxNo?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  timeZoneId: string;
  currencyCode: string;
  fiscalYearStartMonth: number;
  isActive: boolean;
  createdDate: string;
};

export type SaveCompany = Omit<CompanyProfile, "id" | "createdDate">;

export type DepartmentRow = {
  id: string;
  companyId: string;
  companyCode: string;
  companyName: string;
  code?: string | null;
  name: string;
  isActive: boolean;
  createdDate: string;
};

export type SaveDepartment = { companyId: string; code?: string; name: string; isActive: boolean };

export type DesignationRow = DepartmentRow & { isLead: boolean };
export type SaveDesignation = { companyId?: string; code?: string; name: string; isLead: boolean; isActive: boolean };

export type BranchRow = {
  id: string;
  companyId: string;
  companyCode: string;
  companyName: string;
  code?: string | null;
  name: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  timeZoneId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isHeadOffice: boolean;
  isActive: boolean;
  createdDate: string;
};

export type SaveBranch = {
  companyId?: string;
  code?: string;
  name: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  timeZoneId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isHeadOffice: boolean;
  isActive: boolean;
};

const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const page = { pageNumber: 1, pageSize: 1000 };

function cleanDesignation(body: SaveDesignation): SaveDesignation {
  return { ...body, companyId: body.companyId || undefined };
}

export const organizationApi = {
  lookups: () => apiGet<OrgLookups>("/api/v1/organization/lookups"),
  companies: (filters: Record<string, string | undefined>) => apiGet<Paged<CompanyProfile>>(`/api/v1/organization/companies/filter${qs({ ...page, ...filters })}`),
  company: (id: string) => apiGet<CompanyProfile>(`/api/v1/organization/companies/${id}`),
  createCompany: (body: SaveCompany) => apiPost<CompanyProfile>("/api/v1/organization/companies", body),
  updateCompany: (id: string, body: SaveCompany) => apiPut<CompanyProfile>(`/api/v1/organization/companies/${id}`, body),
  deleteCompany: (id: string) => apiDelete(`/api/v1/organization/companies/${id}`),
  departments: (filters: Record<string, string | undefined>) => apiGet<Paged<DepartmentRow>>(`/api/v1/organization/departments/filter${qs({ ...page, ...filters })}`),
  createDepartment: (body: SaveDepartment) => apiPost<DepartmentRow>("/api/v1/organization/departments", body),
  updateDepartment: (id: string, body: SaveDepartment) => apiPut<DepartmentRow>(`/api/v1/organization/departments/${id}`, body),
  deleteDepartment: (id: string) => apiDelete(`/api/v1/organization/departments/${id}`),
  designations: (filters: Record<string, string | undefined>) => apiGet<Paged<DesignationRow>>(`/api/v1/organization/designations/filter${qs({ ...page, ...filters })}`),
  createDesignation: (body: SaveDesignation) => apiPost<DesignationRow>("/api/v1/organization/designations", cleanDesignation(body)),
  updateDesignation: (id: string, body: SaveDesignation) => apiPut<DesignationRow>(`/api/v1/organization/designations/${id}`, cleanDesignation(body)),
  deleteDesignation: (id: string) => apiDelete(`/api/v1/organization/designations/${id}`),
  branches: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<BranchRow>>(`/api/v1/organization/branches/filter${qs({ ...page, ...filters })}`),
  createBranch: (body: SaveBranch) => apiPost<BranchRow>("/api/v1/organization/branches", body),
  updateBranch: (id: string, body: SaveBranch) => apiPut<BranchRow>(`/api/v1/organization/branches/${id}`, body),
  deleteBranch: (id: string) => apiDelete(`/api/v1/organization/branches/${id}`),
};

export const organizationKeys = {
  all: ["organization"] as const,
  lookups: ["organization", "lookups"] as const,
  companies: (filters: object) => ["organization", "companies", filters] as const,
  departments: (filters: object) => ["organization", "departments", filters] as const,
  designations: (filters: object) => ["organization", "designations", filters] as const,
  branches: (filters: object) => ["organization", "branches", filters] as const,
};
