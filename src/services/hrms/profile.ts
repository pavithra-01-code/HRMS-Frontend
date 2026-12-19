import { apiDelete, apiGet, apiPost, apiPostForm, apiPut, http, type ApiResponse } from './client';

export type AddressDto = {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
};

export type ProfileSectionCompletion = {
  key: string;
  label: string;
  percent: number;
  pending: string[];
};

export type MyProfile = {
  isLinked: boolean;
  canEdit: boolean;
  canEditHrFields: boolean;
  completionPercent: number;
  completion: ProfileSectionCompletion[];
  header?: {
    id: string;
    fullName: string;
    initials: string;
    photoUrl?: string | null;
    photoIsLocal: boolean;
    employeeCode: string;
    joinDate: string;
    designation?: string | null;
    department?: string | null;
    location?: string | null;
    employmentStatus?: string | null;
    employmentType?: string | null;
  } | null;
  personal?: {
    firstName: string;
    middleName?: string | null;
    lastName: string;
    email?: string | null;
    personalEmail?: string | null;
    phone?: string | null;
    workPhone?: string | null;
    workExtension?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    maritalStatus?: string | null;
    nationality?: string | null;
    bloodGroup?: string | null;
    weddingAnniversary?: string | null;
    fatherOrSpouseName?: string | null;
    photoUrl?: string | null;
    presentAddress: AddressDto;
    sameAsPresentAddress: boolean;
    permanentAddress: AddressDto;
  } | null;
  professional?: {
    employeeCode: string;
    departmentId?: string | null;
    departmentName?: string | null;
    designationId?: string | null;
    designationName?: string | null;
    branchId?: string | null;
    branchName?: string | null;
    shiftId?: string | null;
    shiftName?: string | null;
    location?: string | null;
    reportingManagerId?: string | null;
    reportingManagerName?: string | null;
    secondaryManagerId?: string | null;
    secondaryManagerName?: string | null;
    joinDate: string;
    confirmationDate?: string | null;
    probationEndDate?: string | null;
    terminationDate?: string | null;
    employmentType: string;
    employmentStatus: string;
    isActive: boolean;
  } | null;
};

export type UpdateProfile = NonNullable<MyProfile["personal"]> & {
  departmentId?: string | null;
  designationId?: string | null;
  branchId?: string | null;
  shiftId?: string | null;
  location?: string | null;
  reportingManagerId?: string | null;
  secondaryManagerId?: string | null;
  joinDate?: string | null;
  confirmationDate?: string | null;
  probationEndDate?: string | null;
  employmentType?: string | null;
  employmentStatus?: string | null;
  isActive?: boolean | null;
};

export type LookupOption = { id: string; name: string };
export type ProfileLookups = {
  departments: LookupOption[];
  designations: LookupOption[];
  branches: LookupOption[];
  shifts: LookupOption[];
  managers: LookupOption[];
};

export type LanguageRow = { name: string; read: boolean; write: boolean; speak: boolean };
export type IdentityProfile = {
  canEdit: boolean;
  aadhaarNumber?: string | null;
  panNumber?: string | null;
  uanNumber?: string | null;
  passportNumber?: string | null;
  passportIssueDate?: string | null;
  passportExpiryDate?: string | null;
  visaNumber?: string | null;
  visaExpiryDate?: string | null;
  languages: LanguageRow[];
};

export type BankProfile = {
  canEdit: boolean;
  accountHolderName?: string | null;
  bankName?: string | null;
  branch?: string | null;
  accountType?: string | null;
  accountNumber?: string | null;
  ifsc?: string | null;
  taxId?: string | null;
};

export type ProfileRecord = { id: string } & Record<string, unknown>;

export const profileKeys = {
  all: ["me-profile"] as const,
  detail: () => [...profileKeys.all, "detail"] as const,
  section: (name: string) => [...profileKeys.all, name] as const
};

const root = "/api/v1/me/profile";

function subjectConfig(employeeId?: string, extra?: Record<string, unknown>) {
  const params = { ...(extra ?? {}), ...(employeeId ? { employeeId } : {}) };
  return Object.keys(params).length ? { params } : undefined;
}

export function createProfileApi(employeeId?: string) {
  const query = (extra?: Record<string, unknown>) => subjectConfig(employeeId, extra);
  return {
    get: () => apiGet<MyProfile>(root, query()),
    update: (dto: UpdateProfile) => apiPut<MyProfile>(root, dto, query()),
    lookups: () => apiGet<ProfileLookups>(`${root}/lookups`, query()),
    identity: (forEdit: boolean) => apiGet<IdentityProfile>(`${root}/identity`, query({ forEdit })),
    saveIdentity: (dto: IdentityProfile) => apiPut<IdentityProfile>(`${root}/identity`, dto, query()),
    bank: (forEdit: boolean) => apiGet<BankProfile>(`${root}/bank`, query({ forEdit })),
    saveBank: (dto: BankProfile) => apiPut<BankProfile>(`${root}/bank`, dto, query()),
    list: <T>(section: string) => apiGet<T[]>(`${root}/${section}`, query()),
    create: <T>(section: string, dto: unknown) => apiPost<T>(`${root}/${section}`, dto, query()),
    updateSection: <T>(section: string, id: string, dto: unknown) => apiPut<T>(`${root}/${section}/${id}`, dto, query()),
    remove: (section: string, id: string) => apiDelete(`${root}/${section}/${id}`, query()),
    photoUrl: () => (employeeId ? `${root}/photo?employeeId=${encodeURIComponent(employeeId)}` : `${root}/photo`),
    getPhotoBlob: async () => {
      const path = employeeId
        ? `/v1/me/profile/photo?employeeId=${encodeURIComponent(employeeId)}`
        : '/v1/me/profile/photo';
      const response = await http.get<Blob>(path, { responseType: 'blob', ...query() });
      return response.data;
    },
    uploadDocument: (file: File, dto: Record<string, unknown>) => {
      const body = new FormData();
      body.append("file", file);
      Object.entries(dto).forEach(([key, value]) => {
        if (value == null || value === "") return;
        body.append(key, String(value));
      });
      const path = employeeId ? `${root}/documents/upload?employeeId=${encodeURIComponent(employeeId)}` : `${root}/documents/upload`;
      return apiPostForm<ProfileRecord>(path, body);
    },
    uploadPhoto: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      const response = await http.post<ApiResponse<MyProfile>>(`${root}/photo`, body, {
        headers: { "Content-Type": "multipart/form-data" },
        ...query()
      });
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message ?? "Upload failed.");
      }
      return response.data.data;
    }
  };
}

export const profileApi = createProfileApi();
