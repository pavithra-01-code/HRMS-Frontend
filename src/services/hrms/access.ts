import { apiGet, apiPost, apiPut } from './client';

export type AccessLookup = { id: string; name: string };
export type AccessLookups = { roles: AccessLookup[] };
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };
export type UserRow = { id: string; fullName: string; email: string; roleId?: string | null; roleName?: string | null; isActive: boolean; createdDate: string };
export type UserDetail = { id: string; firstName: string; lastName: string; email: string; phone?: string | null; roleId?: string | null; roleIds?: string[]; isActive: boolean };
export type PermissionItem = { id: string; code: string; name: string; module: string };
export type RoleMatrixItem = {
  id: string;
  name: string;
  isSystem: boolean;
  isActive: boolean;
  permissionIds: string[];
  description?: string | null;
  assignedUserCount?: number;
};
export type AccessMatrix = { roles: RoleMatrixItem[]; permissions: PermissionItem[] };
export type CreateRolePayload = {
  name: string;
  permissionIds: string[];
  description?: string;
  copyFromRoleId?: string;
};

const root = "/api/v1/access";
const qs = (filters: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); });
  return params.toString();
};

function asList<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function readId(value: unknown): string {
  if (value == null) return '';
  return String(value);
}

export function normalizeUserPage(raw: unknown): Paged<UserRow> {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const items = asList<Record<string, unknown>>(record.items ?? record.Items).map(normalizeUserRow);
  return {
    items,
    totalCount: Number(record.totalCount ?? record.TotalCount ?? items.length) || 0,
    pageNumber: Number(record.pageNumber ?? record.PageNumber ?? 1) || 1,
    pageSize: Number(record.pageSize ?? record.PageSize ?? items.length) || items.length,
  };
}

export function normalizeUserRow(raw: Record<string, unknown>): UserRow {
  const isActive = raw.isActive ?? raw.IsActive;
  return {
    id: readId(raw.id ?? raw.Id),
    fullName: String(raw.fullName ?? raw.FullName ?? '').trim(),
    email: String(raw.email ?? raw.Email ?? ''),
    roleId: readId(raw.roleId ?? raw.RoleId) || null,
    roleName: (raw.roleName ?? raw.RoleName) == null ? null : String(raw.roleName ?? raw.RoleName),
    isActive: isActive !== false,
    createdDate: String(raw.createdDate ?? raw.CreatedDate ?? ''),
  };
}

export function normalizeUserDetail(raw: unknown): UserDetail {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const roleIds = asList(record.roleIds ?? record.RoleIds).map(readId).filter(Boolean);
  const roleId = readId(record.roleId ?? record.RoleId) || roleIds[0] || '';
  const isActive = record.isActive ?? record.IsActive;
  return {
    id: readId(record.id ?? record.Id),
    firstName: String(record.firstName ?? record.FirstName ?? ''),
    lastName: String(record.lastName ?? record.LastName ?? ''),
    email: String(record.email ?? record.Email ?? ''),
    phone: record.phone == null && record.Phone == null ? null : String(record.phone ?? record.Phone ?? ''),
    roleId: roleId || null,
    roleIds,
    isActive: isActive !== false,
  };
}

export function normalizeAccessMatrix(raw: unknown): AccessMatrix {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const roles = asList<Record<string, unknown>>(record.roles ?? record.Roles).map((role) => ({
    id: readId(role.id ?? role.Id),
    name: String(role.name ?? role.Name ?? 'Role'),
    isSystem: Boolean(role.isSystem ?? role.IsSystem),
    isActive: role.isActive !== false && role.IsActive !== false,
    permissionIds: asList(role.permissionIds ?? role.PermissionIds).map(readId),
    description:
      role.description == null && role.Description == null
        ? null
        : String(role.description ?? role.Description ?? ''),
    assignedUserCount: Number(role.assignedUserCount ?? role.AssignedUserCount ?? 0) || 0,
  }));
  const permissions = asList<Record<string, unknown>>(record.permissions ?? record.Permissions).map(
    (item) => ({
      id: readId(item.id ?? item.Id),
      code: String(item.code ?? item.Code ?? ''),
      name: String(item.name ?? item.Name ?? ''),
      module: String(item.module ?? item.Module ?? 'Other'),
    }),
  );
  return { roles, permissions };
}

export const accessApi = {
  lookups: async () => {
    const raw = await apiGet<AccessLookups | Record<string, unknown>>(`${root}/lookups`);
    const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const roles = asList<Record<string, unknown>>(record.roles ?? record.Roles).map((role) => ({
      id: readId(role.id ?? role.Id),
      name: String(role.name ?? role.Name ?? 'Role'),
    }));
    return { roles };
  },
  users: async (filters: Record<string, string | number | undefined>) =>
    normalizeUserPage(await apiGet(`${root}/users/filter?${qs(filters)}`)),
  user: async (id: string) => normalizeUserDetail(await apiGet(`${root}/users/${id}`)),
  saveUser: (id: string, body: { firstName: string; lastName: string; phone?: string; roleId?: string; roleIds?: string[]; isActive: boolean }) => apiPut<UserDetail>(`${root}/users/${id}`, body),
  password: (id: string, body: { newPassword: string; confirmPassword: string }) => apiPost<boolean>(`${root}/users/${id}/password`, body),
  matrix: async () => normalizeAccessMatrix(await apiGet(`${root}/matrix`)),
  createRole: async (body: CreateRolePayload) => {
    const raw = await apiPost<RoleMatrixItem | Record<string, unknown>>(`${root}/roles`, body);
    return normalizeAccessMatrix({ roles: [raw], permissions: [] }).roles[0]!;
  },
  savePermissions: async (id: string, permissionIds: string[]) => {
    const raw = await apiPut<RoleMatrixItem | Record<string, unknown>>(`${root}/roles/${id}/permissions`, {
      permissionIds,
    });
    return normalizeAccessMatrix({ roles: [raw], permissions: [] }).roles[0]!;
  },
};

export const accessKeys = {
  all: ["access"] as const,
  lookups: ["access", "lookups"] as const,
  users: (filters: object) => ["access", "users", filters] as const,
  matrix: ["access", "matrix"] as const
};
