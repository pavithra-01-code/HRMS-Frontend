import { apiDelete, apiGet, apiPost, apiPostForm, apiPut, http } from './client';

export type DirectoryOption = {
  id: string;
  name: string;
  organizationId?: string | null;
  code?: string | null;
  companyId?: string | null;
};

export type OrgChartNode = {
  id: string;
  employeeCode: string;
  fullName: string;
  initials: string;
  organizationId: string;
  organization: string;
  departmentId?: string | null;
  department: string;
  designationId?: string | null;
  designation: string;
  reportingManagerId?: string | null;
  reportingManagerName?: string | null;
  employmentStatus: string;
  isActive: boolean;
};

export type DirectoryLookups = {
  organizations: DirectoryOption[];
  departments: DirectoryOption[];
  designations: DirectoryOption[];
  locations: DirectoryOption[];
  statuses: DirectoryOption[];
  shifts: DirectoryOption[];
  employmentTypes: DirectoryOption[];
  managers: DirectoryOption[];
  roles?: DirectoryOption[];
  countryRegions?: DirectoryOption[];
  legalEntities?: DirectoryOption[];
};

export type EmployeeListItem = {
  id: string;
  employeeCode: string;
  fullName: string;
  initials: string;
  officialEmail: string;
  organization: string;
  department: string;
  designation: string;
  location: string;
  joinDate: string;
  employmentType: string;
  employmentStatus: string;
  isActive: boolean;
};

export type EmployeePage = {
  items: EmployeeListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type EmployeeDetail = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  officialEmail: string;
  personalEmail?: string | null;
  phone?: string | null;
  organizationId: string;
  organization: string;
  departmentId: string;
  department: string;
  designationId: string;
  designation: string;
  locationId: string;
  location: string;
  reportingManagerId?: string | null;
  reportingManagerName?: string | null;
  secondaryManagerId?: string | null;
  secondaryManagerName?: string | null;
  shiftId: string;
  shift: string;
  joinDate: string;
  employmentType: string;
  employmentStatus: string;
  isActive: boolean;
  gender: string;
  confirmationDate?: string | null;
  probationEndDate?: string | null;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  countryRegionId?: string | null;
  countryRegionName?: string | null;
  bloodGroup?: string | null;
};

export type SaveEmployee = {
  firstName: string;
  lastName: string;
  officialEmail: string;
  personalEmail?: string | null;
  phone?: string | null;
  organizationId: string;
  departmentId: string;
  designationId: string;
  locationId: string;
  reportingManagerId?: string | null;
  secondaryManagerId?: string | null;
  shiftId: string;
  joinDate: string;
  employmentType: string;
  employmentStatus: string;
  isActive: boolean;
  password?: string | null;
  confirmationDate?: string | null;
  probationEndDate?: string | null;
  roleId?: string | null;
  loginEnabled?: boolean;
  legalEntityId?: string | null;
  countryRegionId?: string | null;
  bloodGroup?: string | null;
};

export type EmployeeKpi = { key: string; label: string; value: number; trend: string; tone: string; icon: string };
export type NamedCount = { name: string; count: number };
export type GrowthPoint = { year: number; headcount: number };
export type LocationPin = { name: string; country: string; count: number; x: number; y: number; latitude?: number | null; longitude?: number | null; remote?: boolean };

export type DirectoryInsights = {
  kpis: EmployeeKpi[];
  growth: GrowthPoint[];
  departments: NamedCount[];
  verificationPercent: number;
  coverage: {
    countries: number;
    locations: number;
    remoteWorkforce: number;
    largestHub: string;
    pins: LocationPin[];
    locationCounts: NamedCount[];
  };
  diversity: {
    men: number;
    women: number;
    genderBalanceIndex: string;
    departmentDiversity: number;
    internationalPresence: string;
    inclusionScore: string;
  };
  leave: {
    pending: number;
    approved: number;
    rejected: number;
    pendingDays: number;
    months: { label: string; pending: number; approved: number; rejected: number }[];
  };
};

export type DirectoryQuery = {
  pageNumber: number;
  pageSize: number;
  search: string;
  organizations: string[];
  departments: string[];
  designations: string[];
  locations: string[];
  statuses: string[];
};

export type ImportResult = {
  fileName: string;
  message: string;
  totalRows: number;
  successCount: number;
  failedCount: number;
  errors: { rowNumber: number; message: string }[];
};

export type ImportRowError = ImportResult["errors"][number];

export const emptyDirectoryQuery = (): DirectoryQuery => ({
  pageNumber: 1,
  pageSize: 10,
  search: "",
  organizations: [],
  departments: [],
  designations: [],
  locations: [],
  statuses: []
});

function toParams(query: DirectoryQuery, paged: boolean) {
  const params = new URLSearchParams();
  if (paged) {
    params.set("pageNumber", String(query.pageNumber));
    params.set("pageSize", String(query.pageSize));
  }
  if (query.search.trim()) params.set("search", query.search.trim());
  for (const value of query.organizations) params.append("organizations", value);
  for (const value of query.departments) params.append("departments", value);
  for (const value of query.designations) params.append("designations", value);
  for (const value of query.locations) params.append("locations", value);
  for (const value of query.statuses) params.append("statuses", value);
  return params;
}

const root = "/api/v1/employees";

export const employeesApi = {
  list: (query: DirectoryQuery) => apiGet<EmployeePage>(root, { params: toParams(query, true) }),
  insights: (query: DirectoryQuery) => apiGet<DirectoryInsights>(`${root}/insights`, { params: toParams(query, false) }),
  lookups: () => apiGet<DirectoryLookups>(`${root}/lookups`),
  get: (id: string) => apiGet<EmployeeDetail>(`${root}/${id}`),
  create: (dto: SaveEmployee) => apiPost<EmployeeDetail>(root, dto),
  update: (id: string, dto: SaveEmployee) => apiPut<EmployeeDetail>(`${root}/${id}`, dto),
  remove: (id: string) => apiDelete(`${root}/${id}`),
  export: (query: DirectoryQuery) => http.get<Blob>(`${root}/export`, { params: toParams(query, false), responseType: "blob" }),
  template: () => http.get<Blob>(`${root}/import-template`, { responseType: "blob" }),
  orgChart: () => apiGet<OrgChartNode[]>(`${root}/org-chart`),
  reassignManager: (id: string, reportingManagerId: string) =>
    apiPut<OrgChartNode>(`${root}/${id}/reporting-manager`, { reportingManagerId }),
  updateOrgRole: (id: string, departmentId: string, designationId: string) =>
    apiPut<OrgChartNode>(`${root}/${id}/org-role`, { departmentId, designationId }),
  importFile: async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    // apiClient unwraps ApiResponse<T> → T on success
    const imported = await apiPostForm<ImportResult>(`${root}/import`, body);
    return (
      imported ?? {
        fileName: file.name,
        message: "Import finished.",
        totalRows: 0,
        successCount: 0,
        failedCount: 0,
        errors: [],
      }
    );
  },
};

export const employeeKeys = {
  all: ["employees"] as const,
  list: (query: DirectoryQuery) => ["employees", "list", query] as const,
  insights: (query: DirectoryQuery) => ["employees", "insights", query] as const,
  lookups: ["employees", "lookups"] as const,
  detail: (id: string) => ["employees", "detail", id] as const,
  orgChart: ["employees", "org-chart"] as const
};
