import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import {
  EmployeePreviewDialog,
  type EmployeePreviewData,
} from '../components/EmployeePreviewDialog';
import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import type { Employee } from '../types/employee.types';
import { resolveEmployeePreviewByName } from '../utils/demoNameResolver';
import {
  employeeToPreviewData,
  seedToPreviewData,
  type EmployeePreviewSeed,
} from '../utils/employeePreviewData';

import { EmployeePreviewContext } from './employeePreviewContext';

interface EmployeePreviewProviderProps {
  children: ReactNode;
}

function isPreviewData(input: unknown): input is EmployeePreviewData {
  if (typeof input !== 'object' || input === null) return false;
  const data = input as EmployeePreviewData;
  return (
    typeof data.employeeId === 'string' &&
    data.employeeId.length > 0 &&
    typeof data.code === 'string' &&
    data.code.length > 0 &&
    typeof data.designation === 'string' &&
    data.designation.length > 0 &&
    typeof data.fullName === 'string' &&
    typeof data.avatarUrl === 'string'
  );
}

function isEmployee(input: unknown): input is Employee {
  return (
    typeof input === 'object' &&
    input !== null &&
    'id' in input &&
    'workEmail' in input &&
    'dateOfJoining' in input
  );
}

export function EmployeePreviewProvider({ children }: EmployeePreviewProviderProps) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<EmployeePreviewData | null>(null);

  const openPreview = useCallback(
    (input: Employee | EmployeePreviewSeed | EmployeePreviewData) => {
      if (isEmployee(input)) {
        setPreview(employeeToPreviewData(input));
        return;
      }

      const seed = input as EmployeePreviewSeed;
      const resolved = resolveEmployeePreviewByName(seed.fullName);
      if (resolved) {
        setPreview({
          ...employeeToPreviewData(resolved),
          fullName: seed.fullName || resolved.fullName,
          avatarUrl: seed.avatarUrl || resolved.avatarUrl || '',
          designation: seed.designation || resolved.designation,
        });
        return;
      }

      if (isPreviewData(input)) {
        setPreview(input);
        return;
      }

      const data = seedToPreviewData(seed);
      if (data) setPreview(data);
    },
    [],
  );

  const value = useMemo(() => ({ openPreview }), [openPreview]);

  return (
    <EmployeePreviewContext.Provider value={value}>
      {children}
      <EmployeePreviewDialog
        employee={preview}
        open={preview !== null}
        onOpenChange={(open) => !open && setPreview(null)}
        onOpenFullProfile={(employeeId) => {
          if (!employeeId.trim()) return;
          navigate(EMPLOYEE_ROUTES.detail(employeeId));
          setPreview(null);
        }}
      />
    </EmployeePreviewContext.Provider>
  );
}
