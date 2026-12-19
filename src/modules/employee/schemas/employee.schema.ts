import { z } from 'zod';

import type { CustomFieldDefinition, EntityFieldRules } from '@/types/client/client.types';
import { applyFieldRules, buildCustomFieldSchema } from '@/utils/validation/fieldRules';
import {
  zEmail,
  zEnum,
  zISODate,
  zPersonName,
  zPhone,
  zRequiredText,
} from '@/utils/validation/zodHelpers';

import { BLOOD_GROUPS, EMPLOYEE_STATUSES, EMPLOYMENT_TYPES } from '../constants/employee.constants';

/**
 * Base employee schema. Fields a client may disable or require (personalEmail, phone,
 * bloodGroup, salary) are optional here; client field rules can only remove or tighten them.
 */
export const baseEmployeeSchema = z.object({
  firstName: zPersonName('First name'),
  lastName: zPersonName('Last name'),
  workEmail: zEmail('Work email'),
  personalEmail: zEmail('Personal email').optional(),
  phone: zPhone().optional(),
  organizationId: zRequiredText('Organization').regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Choose an organization',
  ),
  legalEntityId: z.string().optional(),
  companyOrganizationId: z.string().optional(),
  departmentId: zRequiredText('Department').regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Choose a department',
  ),
  designationId: zRequiredText('Designation').regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Choose a designation',
  ),
  shiftId: zRequiredText('Shift').regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Choose a shift',
  ),
  locationId: z.string().optional(),
  reportingManagerId: z.string().optional(),
  designation: zRequiredText('Designation'),
  employmentType: zEnum(EMPLOYMENT_TYPES, 'Employment type'),
  status: zEnum(EMPLOYEE_STATUSES, 'Status'),
  dateOfJoining: zISODate('Date of joining'),
  bloodGroup: zEnum(BLOOD_GROUPS, 'Blood group').optional(),
  bloodGroupOther: z.string().optional(),
  salary: z
    .number({ error: 'Salary must be a number' })
    .positive('Salary must be positive')
    .optional(),
  password: z.string().optional(),
  roleId: z.string().optional(),
});

type CustomFieldValues = { customFields: Record<string, unknown> };

export type EmployeeFormInput = z.input<typeof baseEmployeeSchema> & CustomFieldValues;
export type EmployeeFormValues = z.output<typeof baseEmployeeSchema> & CustomFieldValues;

/** The schema actually used by the form for the current client. */
export function buildEmployeeSchema(
  rules: EntityFieldRules,
  customFields: readonly CustomFieldDefinition[],
  options?: { requireLoginRole?: boolean },
): z.ZodType<EmployeeFormValues, EmployeeFormInput> {
  // Field rules only remove or tighten optional fields, so the static shape still describes it.
  return applyFieldRules(baseEmployeeSchema, rules)
    .extend({
      customFields: buildCustomFieldSchema(customFields),
    })
    .superRefine((value, ctx) => {
      if (options?.requireLoginRole && !String(value.roleId ?? '').trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['roleId'],
          message: 'Choose a role permission',
        });
      }
      const password = String(value.password ?? '').replace(/\s/g, '');
      if (password.length > 0 && password.length < 6) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: 'Password must be at least 6 characters',
        });
      }
      if (value.bloodGroup === 'Other' && !String(value.bloodGroupOther ?? '').trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['bloodGroupOther'],
          message: 'Enter blood group',
        });
      }
      if (String(value.bloodGroupOther ?? '').trim().length > 50) {
        ctx.addIssue({
          code: 'custom',
          path: ['bloodGroupOther'],
          message: 'Blood group must be 50 characters or fewer',
        });
      }
    }) as unknown as z.ZodType<EmployeeFormValues, EmployeeFormInput>;
}
