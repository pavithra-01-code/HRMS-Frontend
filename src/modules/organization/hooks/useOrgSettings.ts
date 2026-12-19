import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';
import { employeeKeys } from '@/modules/employee';

import { organizationKeys, organizationQueries } from '../queries/organization.queries';
import { organizationService } from '../services/organization.service';
import type {
  CompanyProfile,
  CompanyProfilePayload,
  DepartmentPayload,
  GradeBand,
  GradePayload,
  OrgDepartment,
} from '../types/orgSettings.types';

export function useOrgSettings() {
  return useQuery(organizationQueries.settings());
}

function useInvalidateOrganization() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: organizationKeys.all });
}

export function useUpdateCompanyProfile() {
  const invalidate = useInvalidateOrganization();
  return useApiMutation<CompanyProfile, CompanyProfilePayload>({
    mutationFn: organizationService.saveCompany,
    successMessage: 'Company profile saved',
    errorTitle: 'Could not save the company profile',
    onSuccess: invalidate,
  });
}

export function useSaveDepartment() {
  const queryClient = useQueryClient();
  const invalidateOrganization = useInvalidateOrganization();
  const invalidate = () =>
    Promise.all([
      invalidateOrganization(),
      queryClient.invalidateQueries({ queryKey: employeeKeys.departments() }),
    ]);
  return useApiMutation<OrgDepartment, DepartmentPayload & { departmentId?: string }>({
    mutationFn: ({ departmentId, ...payload }) =>
      departmentId
        ? organizationService.updateDepartment(departmentId, payload)
        : organizationService.createDepartment(payload),
    successMessage: (department, { departmentId }) =>
      departmentId ? `${department.name} updated` : `${department.name} department created`,
    errorTitle: 'Could not save the department',
    onSuccess: invalidate,
  });
}

export function useToggleDepartmentArchive() {
  const invalidate = useInvalidateOrganization();
  return useApiMutation<OrgDepartment, OrgDepartment>({
    mutationFn: (department) =>
      organizationService.setDepartmentStatus(department.id, {
        status: department.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE',
      }),
    successMessage: (department) =>
      department.status === 'ARCHIVED'
        ? `${department.name} archived`
        : `${department.name} restored`,
    errorTitle: 'Could not change the department',
    onSuccess: invalidate,
  });
}

export function useSaveGrade() {
  const invalidate = useInvalidateOrganization();
  return useApiMutation<GradeBand, GradePayload & { gradeId?: string }>({
    mutationFn: ({ gradeId, ...payload }) =>
      gradeId
        ? organizationService.updateGrade(gradeId, payload)
        : organizationService.createGrade(payload),
    successMessage: (grade, { gradeId }) =>
      gradeId ? `${grade.code} ${grade.name} updated` : `${grade.code} ${grade.name} added`,
    errorTitle: 'Could not save the grade band',
    onSuccess: invalidate,
  });
}
