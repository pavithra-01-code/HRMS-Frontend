import { useContext } from 'react';

import { EmployeePreviewContext } from '../context/employeePreviewContext';

export function useEmployeePreview() {
  const context = useContext(EmployeePreviewContext);
  if (!context) {
    throw new Error('useEmployeePreview must be used within EmployeePreviewProvider');
  }
  return context;
}

/** Safe for shared avatars; no-op when the provider is not mounted. */
export function useEmployeePreviewOptional() {
  return useContext(EmployeePreviewContext);
}
