import { createContext } from 'react';

import type { EmployeePreviewData } from '../components/EmployeePreviewDialog';
import type { Employee } from '../types/employee.types';
import type { EmployeePreviewSeed } from '../utils/employeePreviewData';

export interface EmployeePreviewContextValue {
  openPreview: (input: Employee | EmployeePreviewSeed | EmployeePreviewData) => void;
}

export const EmployeePreviewContext = createContext<EmployeePreviewContextValue | null>(null);
