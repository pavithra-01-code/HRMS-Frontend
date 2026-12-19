import { apiDelete, apiGet, apiPost, apiPut } from './client';
import type { PagedRequest, PagedResult } from "./types";

export type LookupCategoryListDto = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

export type LookupCategoryDto = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
};

export type LookupCategoryWriteDto = {
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
};

export const lookupCategoryKeys = {
  all: ["lookup-categories"] as const,
  list: (params: PagedRequest) => [...lookupCategoryKeys.all, "list", params] as const
};

export const lookupCategoriesApi = {
  list: (params: PagedRequest) =>
    apiGet<PagedResult<LookupCategoryListDto>>("/api/v1/lookup-categories", { params }),
  search: (params: PagedRequest) =>
    apiGet<PagedResult<LookupCategoryListDto>>("/api/v1/lookup-categories/search", { params }),
  get: (id: string) => apiGet<LookupCategoryDto>(`/api/v1/lookup-categories/${id}`),
  create: (dto: LookupCategoryWriteDto) => apiPost<LookupCategoryDto>("/api/v1/lookup-categories", dto),
  update: (id: string, dto: LookupCategoryWriteDto) =>
    apiPut<LookupCategoryDto>(`/api/v1/lookup-categories/${id}`, dto),
  remove: (id: string) => apiDelete(`/api/v1/lookup-categories/${id}`),
  restore: (id: string) => apiPost<unknown>(`/api/v1/lookup-categories/${id}/restore`)
};
