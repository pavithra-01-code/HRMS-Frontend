import { useState } from 'react';

import { fileService, type UploadedFile } from '@/services/file/file.service';

import { useApiMutation } from './useApiMutation';

export function useFileUpload(category: string) {
  const [progress, setProgress] = useState(0);

  const mutation = useApiMutation<UploadedFile, File>({
    mutationFn: (file) => {
      setProgress(0);
      return fileService.upload(file, { category, onProgress: setProgress });
    },
    errorTitle: 'Upload failed',
  });

  return { ...mutation, upload: mutation.mutateAsync, progress };
}
