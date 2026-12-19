/**
 * Public API of the employee module. Other modules import from here only
 * (e.g. to prefetch or invalidate employee data), never from internal folders.
 */
export { EMPLOYEE_ROUTES } from './constants/employee.constants';
export { EmployeePreviewProvider } from './context/EmployeePreviewProvider';
export { useEmployeePreview, useEmployeePreviewOptional } from './hooks/useEmployeePreview';
export { PreviewableEmployeeAvatar } from './components/PreviewableEmployeeAvatar';
export { EmployeeAvatarStack } from './components/EmployeeAvatarStack';
export type { EmployeePreviewData } from './components/EmployeePreviewDialog';
export { useDepartmentIcons } from './hooks/useDepartmentIcons';
export { useDepartmentOptions } from './hooks/useDepartmentOptions';
export { useEmployeeOptions } from './hooks/useEmployeeOptions';
export { employeeKeys, employeeQueries } from './queries/employee.queries';
export type { Employee, EmployeeListParams } from './types/employee.types';
