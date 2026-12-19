import { apiGet, apiPost, apiPostForm, apiPut } from './client';
import type { PagedResult } from "./types";

export type AssetAccess = {
  scope: string;
  canManageAssets: boolean;
  canManageCategories: boolean;
  canRequest: boolean;
  canApprove: boolean;
  canAllocate: boolean;
  canViewRegister: boolean;
  canViewHistory: boolean;
  canRequestForOthers: boolean;
  employeeId?: number | null;
  departmentId?: number | null;
  departmentName?: string | null;
};

export type AssetOption = { id: number; name: string; code?: string | null };
export type AssetCategoryOption = AssetOption & {
  itemType: string;
  isLicensable: boolean;
  defaultAssetLifeMonths?: number | null;
  codePrefix?: string | null;
  availableCount: number;
};

export type AssetLookups = {
  categories: AssetCategoryOption[];
  employees: AssetOption[];
  departments: AssetOption[];
  locations: AssetOption[];
  itemTypes: string[];
  statuses: string[];
  conditions: string[];
  licenseTypes: string[];
  depreciationMethods: string[];
  requestStatuses: string[];
  allocationStatuses: string[];
  followUpReasons: string[];
};

export type AssetKpis = {
  totalAssets: number;
  totalAccessories: number;
  available: number;
  allocated: number;
  pendingApproval: number;
  awaitingStock: number;
  pendingAcknowledgement: number;
  licensesExpiringSoon: number;
};

export type AssetCategory = {
  assetCategoryId: number;
  categoryCode: string;
  categoryName: string;
  description?: string | null;
  itemType: string;
  responsibleDepartmentId?: number | null;
  responsibleDepartmentName?: string | null;
  responsibleRole?: string | null;
  codePrefix?: string | null;
  defaultAssetLifeMonths?: number | null;
  requiresSerialNumber: boolean;
  isLicensable: boolean;
  requiresAcknowledgement: boolean;
  requiresReturnOnExit: boolean;
  assetCount: number;
  availableCount: number;
  isActive: boolean;
};

export type AssetRow = {
  assetId: number;
  assetCode: string;
  assetName: string;
  itemType: string;
  assetCategoryId: number;
  categoryName: string;
  serialNumber?: string | null;
  isLicensed: boolean;
  licenseExpiryDate?: string | null;
  assignedEmployee?: string | null;
  assetStatus: string;
  locationName?: string | null;
  invoiceDocumentUrl?: string | null;
  invoiceDocumentName?: string | null;
};

export type AssetHistory = {
  actionDate: string;
  action: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  previousEmployeeName?: string | null;
  newEmployeeName?: string | null;
  remarks?: string | null;
};

export type AssetDetail = AssetRow & {
  assetTag?: string | null;
  brand?: string | null;
  modelNumber?: string | null;
  assetLifeMonths?: number | null;
  depreciationMethod?: string | null;
  salvageValue?: number | null;
  depreciationStartDate?: string | null;
  licenseType?: string | null;
  licenseSeats?: number | null;
  licenseStartDate?: string | null;
  licenseVendor?: string | null;
  vendorName?: string | null;
  invoiceNumber?: string | null;
  poNumber?: string | null;
  purchaseDate?: string | null;
  purchaseCost?: number | null;
  warrantyExpiryDate?: string | null;
  assetCondition: string;
  locationId?: number | null;
  remarks?: string | null;
  history: AssetHistory[];
};

export type AssetUpsert = {
  assetId?: number;
  itemType: string;
  assetCategoryId: number;
  assetName: string;
  assetTag?: string;
  brand?: string;
  modelNumber?: string;
  serialNumber?: string;
  quantity?: number;
  assetLifeMonths?: number | null;
  depreciationMethod?: string | null;
  salvageValue?: number | null;
  depreciationStartDate?: string | null;
  isLicensed: boolean;
  licenseType?: string | null;
  licenseKey?: string | null;
  licenseSeats?: number | null;
  licenseStartDate?: string | null;
  licenseExpiryDate?: string | null;
  licenseVendor?: string | null;
  vendorName?: string;
  invoiceNumber?: string;
  invoiceFileId?: number | null;
  poNumber?: string;
  purchaseDate?: string | null;
  purchaseCost?: number | null;
  warrantyExpiryDate?: string | null;
  assetStatus: string;
  assetCondition: string;
  locationId?: number | null;
  remarks?: string;
};

export type AssetRequestRow = {
  assetRequestId: number;
  requestNumber: string;
  employeeId: number;
  employeeCode?: string | null;
  employeeName: string;
  reportingManagerName?: string | null;
  requestSource: string;
  requestedQuantity: number;
  allocatedQuantity: number;
  requestStatus: string;
  requestedDate: string;
};

export type AssetRequestItem = {
  assetRequestItemId: number;
  assetCategoryId: number;
  categoryName: string;
  requestedQuantity: number;
  approvedQuantity: number;
  allocatedQuantity: number;
  availableQuantity: number;
  purpose?: string | null;
  fulfilmentStatus: string;
};

export type AssetRequestDetail = AssetRequestRow & {
  requiredDate?: string | null;
  remarks?: string | null;
  items: AssetRequestItem[];
};

export type FulfilmentRow = {
  assetRequestItemId: number;
  assetRequestId: number;
  requestNumber: string;
  employeeName: string;
  assetCategoryId: number;
  categoryName: string;
  itemType: string;
  pendingQuantity: number;
  availableQuantity: number;
  fulfilmentStatus: string;
  expectedAvailabilityDate?: string | null;
  lastFollowUpDate?: string | null;
  followUpRemarks?: string | null;
  ageingDays: number;
  isEtaOverdue: boolean;
};

export type AllocationRow = {
  assetAllocationId: number;
  allocationPublicId?: string;
  assetId: number;
  assetCode: string;
  assetName: string;
  categoryName?: string | null;
  serialNumber?: string | null;
  brand?: string | null;
  modelNumber?: string | null;
  employeeId?: number;
  employeePublicId?: string | null;
  employeeName: string;
  employeeCode?: string | null;
  allocatedDate: string;
  expectedReturnDate?: string | null;
  conditionAtAllocation?: string | null;
  allocationStatus: string;
  employeeAcknowledged: boolean;
  acknowledgedDate?: string | null;
  isCurrent: boolean;
  returnRequestDate?: string | null;
  returnRequestReason?: string | null;
  remarks?: string | null;
};

export type OnboardingAssetSummary = {
  assigned: number;
  pendingAcknowledgement: number;
  acknowledged: number;
  availableInventory: number;
};

const root = "/api/v1/assets";
const page = "pageNumber=1&pageSize=200";

function qs(params: Record<string, string | number | boolean | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "" || value === false) return;
    query.set(key, String(value));
  });
  const extra = query.toString();
  return extra ? `${page}&${extra}` : page;
}

export const assetsApi = {
  access: () => apiGet<AssetAccess>(`${root}/access-context`),
  lookups: () => apiGet<AssetLookups>(`${root}/lookups`),
  kpis: () => apiGet<AssetKpis>(`${root}/dashboard/kpis`),
  categories: () => apiGet<PagedResult<AssetCategory>>(`${root}/categories/filter?${page}`),
  category: (id: number) => apiGet<AssetCategory>(`${root}/categories/${id}`),
  saveCategory: (id: number | null, body: Record<string, unknown>) =>
    id ? apiPut<AssetCategory>(`${root}/categories/${id}`, body) : apiPost<AssetCategory>(`${root}/categories`, body),
  assets: (filters: Record<string, string | number | boolean | undefined>) =>
    apiGet<PagedResult<AssetRow>>(`${root}/filter?${qs(filters)}`),
  asset: (id: number) => apiGet<AssetDetail>(`${root}/${id}`),
  saveAsset: (id: number | null, body: AssetUpsert) =>
    id ? apiPut<AssetDetail>(`${root}/${id}`, { ...body, assetId: id }) : apiPost<AssetDetail>(root, body),
  uploadInvoice: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm<{ fileId: number; url: string; fileName: string }>(`${root}/invoice`, form);
  },
  requests: (filters: Record<string, string | number | boolean | undefined>) =>
    apiGet<PagedResult<AssetRequestRow>>(`${root}/requests/filter?${qs(filters)}`),
  request: (id: number) => apiGet<AssetRequestDetail>(`${root}/requests/${id}`),
  saveRequest: (id: number | null, body: Record<string, unknown>, submit: boolean) =>
    id
      ? apiPut<AssetRequestDetail>(`${root}/requests/${id}?submit=${submit}`, { ...body, assetRequestId: id })
      : apiPost<AssetRequestDetail>(`${root}/requests?submit=${submit}`, body),
  approve: (id: number, body: Record<string, unknown>) => apiPost<AssetRequestDetail>(`${root}/requests/${id}/approve`, body),
  reject: (id: number, body: Record<string, unknown>) => apiPost<AssetRequestDetail>(`${root}/requests/${id}/reject`, body),
  fulfilment: (waiting: boolean) =>
    apiGet<PagedResult<FulfilmentRow>>(`${root}/fulfilment/filter?${qs({ awaitingStockOnly: waiting })}`),
  followUp: (id: number, body: Record<string, unknown>) => apiPost<FulfilmentRow>(`${root}/fulfilment/${id}/follow-up`, body),
  allocations: (filters: Record<string, string | number | boolean | undefined>) =>
    apiGet<PagedResult<AllocationRow>>(`${root}/allocations/filter?${qs(filters)}`),
  returns: () => apiGet<PagedResult<AllocationRow>>(`${root}/returns/filter?${page}`),
  allocate: (body: Record<string, unknown>) => apiPost<AllocationRow>(`${root}/allocations`, body),
  allocateAdHoc: (body: Record<string, unknown>) => apiPost<AllocationRow>(`${root}/allocations/ad-hoc`, body),
  assignOnboarding: (body: {
    employeePublicId?: string;
    employeeId?: number;
    assetIds: number[];
    conditionAtAllocation?: string;
    expectedReturnDate?: string | null;
    requiresAcknowledgement?: boolean;
    remarks?: string | null;
  }) => apiPost<AllocationRow[]>(`${root}/allocations/onboarding-assign`, body),
  assignOnboardingCustom: (body: {
    employeePublicId?: string;
    employeeId?: number;
    assetCategoryId: number;
    assetName: string;
    itemType?: string;
    serialNumber?: string | null;
    brand?: string | null;
    modelNumber?: string | null;
    assetTag?: string | null;
    locationId?: number | null;
    conditionAtAllocation?: string;
    expectedReturnDate?: string | null;
    requiresAcknowledgement?: boolean;
    remarks?: string | null;
  }) => apiPost<AllocationRow>(`${root}/allocations/onboarding-assign-custom`, body),
  onboardingSummary: (employeePublicId?: string, employeeId?: number) =>
    apiGet<OnboardingAssetSummary>(
      `${root}/allocations/onboarding-summary?${qs({ employeePublicId, employeeId })}`,
    ),
  cancelPendingAllocation: (id: number) =>
    apiPost<AllocationRow>(`${root}/allocations/${id}/cancel-pending`),
  transfer: (id: number, body: Record<string, unknown>) => apiPost<AllocationRow>(`${root}/allocations/${id}/transfer`, body),
  approveReturn: (id: number) => apiPost<AllocationRow>(`${root}/allocations/${id}/return-approve`),
  rejectReturn: (id: number, reason: string) => apiPost<AllocationRow>(`${root}/allocations/${id}/return-reject`, { rejectionReason: reason }),
  receive: (id: number, body: Record<string, unknown>) => apiPost<AllocationRow>(`${root}/allocations/${id}/return-receive`, body)
};

export const assetKeys = {
  all: ["assets"] as const,
  access: ["assets", "access"] as const,
  lookups: ["assets", "lookups"] as const,
  kpis: ["assets", "kpis"] as const,
  categories: ["assets", "categories"] as const,
  register: (filters: object) => ["assets", "register", filters] as const,
  requests: (filters: object) => ["assets", "requests", filters] as const,
  fulfilment: (waiting: boolean) => ["assets", "fulfilment", waiting] as const,
  allocations: (filters: object) => ["assets", "allocations", filters] as const,
  returns: ["assets", "returns"] as const
};
