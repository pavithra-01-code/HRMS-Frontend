import type { ID } from '@/types/common/common.types';
import { downloadBlob } from '@/utils/export/downloadBlob';

import { apiClient } from '../api/apiClient';

export interface UploadedFile {
  id: ID;
  name: string;
  size: number;
  contentType: string;
  url: string;
}

export interface UploadOptions {
  /** Logical bucket on the backend, e.g. "employee-documents". */
  category: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

const FILE_ENDPOINTS = { upload: '/files' } as const;

export const fileService = {
  upload(file: File, { category, onProgress, signal }: UploadOptions): Promise<UploadedFile> {
    const body = new FormData();
    body.append('file', file);
    body.append('category', category);

    return apiClient
      .post<UploadedFile>(FILE_ENDPOINTS.upload, body, {
        signal,
        onUploadProgress: (event) => {
          if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
        },
      })
      .then((r) => r.data);
  },

  async download(url: string, filename: string): Promise<void> {
    const response = await apiClient.get<Blob>(url, { responseType: 'blob' });
    downloadBlob(response.data, filename);
  },
};
