import { useEffect, useMemo } from 'react';

import { usePermission } from '@/hooks/auth/usePermission';
import { useFieldRules } from '@/hooks/forms/useFieldRules';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { PERMISSIONS } from '@/permissions/permissions';

import { BLOOD_GROUPS, EMPLOYEE_ENTITY } from '../constants/employee.constants';
import { buildEmployeeSchema, type EmployeeFormInput } from '../schemas/employee.schema';
import type { Employee } from '../types/employee.types';

function field(employee: Employee, key: string) {
  const value = employee.customFields?.[key];
  return typeof value === 'string' ? value : value != null ? String(value) : '';
}

function emptyGuid(value: string) {
  return !value || value === '00000000-0000-0000-0000-000000000000' ? '' : value;
}

const STANDARD_BLOOD = new Set<string>(BLOOD_GROUPS.filter((item) => item !== 'Other'));

function toFormValues(employee?: Employee): EmployeeFormInput {
  if (!employee) {
    return {
      firstName: '',
      lastName: '',
      workEmail: '',
      organizationId: '',
      legalEntityId: '',
      companyOrganizationId: '',
      departmentId: '',
      designationId: '',
      shiftId: '',
      locationId: '',
      reportingManagerId: '',
      designation: '',
      employmentType: 'FULL_TIME',
      status: 'PROBATION',
      dateOfJoining: '',
      password: '',
      roleId: '',
      bloodGroupOther: '',
      customFields: {},
    };
  }

  const rawBlood = String(employee.bloodGroup ?? '').trim();
  const isCustomBlood = rawBlood.length > 0 && !STANDARD_BLOOD.has(rawBlood);

  const countryRegionId = emptyGuid(field(employee, 'countryRegionId'));
  const companyOrganizationId = emptyGuid(field(employee, 'organizationId'));
  const legalEntityId = emptyGuid(field(employee, 'legalEntityId'));
  // When hierarchy is used, Organization must be the country region — never the company id
  // (company id is not in the region options and blanks the Select + can wipe dependents).
  const organizationId = countryRegionId || (legalEntityId ? '' : companyOrganizationId);

  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    workEmail: employee.workEmail,
    personalEmail: employee.personalEmail,
    phone: employee.phone,
    organizationId,
    legalEntityId,
    companyOrganizationId,
    departmentId: emptyGuid(employee.departmentId || field(employee, 'departmentId')),
    designationId: emptyGuid(field(employee, 'designationId')),
    shiftId: emptyGuid(field(employee, 'shiftId')),
    locationId: emptyGuid(field(employee, 'locationId')),
    reportingManagerId: emptyGuid(field(employee, 'reportingManagerId')),
    designation: employee.designation,
    employmentType: employee.employmentType,
    status: employee.status,
    dateOfJoining: employee.dateOfJoining,
    password: '',
    roleId: '',
    bloodGroup: (isCustomBlood ? 'Other' : rawBlood || undefined) as EmployeeFormInput['bloodGroup'],
    bloodGroupOther: isCustomBlood ? rawBlood : '',
    salary: employee.salary,
    customFields: employee.customFields,
  };
}

/**
 * Builds the employee form for the current client (field rules + custom fields) and user
 * (salary is only shown with employee.view-salary).
 */
export function useEmployeeForm(employee?: Employee) {
  const fieldRules = useFieldRules(EMPLOYEE_ENTITY);
  const { can } = usePermission();

  const schema = useMemo(
    () =>
      buildEmployeeSchema(fieldRules.rules, fieldRules.customFields, {
        requireLoginRole: !employee,
      }),
    [employee, fieldRules.rules, fieldRules.customFields],
  );

  const form = useZodForm(schema, { defaultValues: toFormValues(employee) });

  useEffect(() => {
    form.reset(toFormValues(employee));
  }, [employee, form]);

  return {
    form,
    fieldRules,
    showSalary: fieldRules.isEnabled('salary') && can(PERMISSIONS.EMPLOYEE.VIEW_SALARY),
  };
}
