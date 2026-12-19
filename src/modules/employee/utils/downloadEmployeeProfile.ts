import { notify } from '@/services/notification/toast.service';
import { printStatement } from '@/utils/export/exportPdf';

import type { Employee } from '../types/employee.types';

export function downloadEmployeeProfile(
  name: string,
  employee: Employee | null | undefined,
  email?: string,
) {
  printStatement({
    filename: 'employee-profile.pdf',
    title: 'Employee profile',
    subtitle: `${name} · ${employee?.code ?? '—'} · Exported ${new Date().toLocaleDateString('en-IN')}`,
    rows: [
      { label: 'Work email', value: employee?.workEmail ?? email ?? '—' },
      { label: 'Mobile', value: employee?.phone ?? '—' },
      { label: 'Department', value: employee?.departmentName ?? '—' },
      { label: 'Designation', value: employee?.designation ?? '—' },
    ],
  });
  notify.success('Profile is ready to print');
}
