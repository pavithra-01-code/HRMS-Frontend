import { z } from 'zod';

import { DEPARTMENT_ICON_KEYS } from '@/components/common/departmentIcons';
import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  COMPANY_SIZES,
  COST_CENTRE_PATTERN,
  CURRENCIES,
  GRADE_LIMITS,
  INDUSTRIES,
} from '../constants/orgSettings.constants';
import { parseList } from '../utils/orgSettings';

export const companyProfileSchema = z.object({
  displayName: zRequiredText('Company name', VALIDATION_LIMITS.nameMaxLength),
  legalName: zRequiredText('Legal name', VALIDATION_LIMITS.nameMaxLength),
  industry: zEnum(INDUSTRIES, 'Industry'),
  companySize: zEnum(COMPANY_SIZES, 'Company size'),
  website: z
    .string({ error: 'Website is required' })
    .trim()
    .pipe(z.url({ protocol: /^https$/, error: 'Enter a full https:// address' })),
  fiscalYearStartMonth: zRequiredText('Fiscal year start').transform(Number),
  currency: zEnum(CURRENCIES, 'Default currency'),
});

export type CompanyProfileInput = z.input<typeof companyProfileSchema>;
export type CompanyProfileValues = z.output<typeof companyProfileSchema>;

export const departmentSchema = z.object({
  name: zRequiredText('Department name', VALIDATION_LIMITS.nameMaxLength),
  code: zRequiredText('Code', 8).regex(/^[A-Z][A-Z0-9-]{1,7}$/, 'Use 2–8 capital letters'),
  icon: zEnum(DEPARTMENT_ICON_KEYS, 'Icon'),
  headId: z.string().optional(),
  parentId: z.string().optional(),
  costCentre: zRequiredText('Cost centre', 7).regex(COST_CENTRE_PATTERN, 'Use the form CC-1234'),
});

export type DepartmentFormInput = z.input<typeof departmentSchema>;
export type DepartmentFormValues = z.output<typeof departmentSchema>;

const zCtc = (label: string) =>
  z
    .number({ error: `${label} is required` })
    .int('Use whole rupees')
    .min(1, `${label} must be more than zero`)
    .max(GRADE_LIMITS.maxCtc, `${label} looks too high`);

export const gradeSchema = z
  .object({
    code: zRequiredText('Grade code', 4).regex(/^[A-Z][0-9]{1,2}$/, 'Use a letter and a number'),
    name: zRequiredText('Band name', VALIDATION_LIMITS.nameMaxLength),
    designations: zRequiredText('Designations', VALIDATION_LIMITS.longTextMaxLength).transform(
      parseList,
    ),
    minCtc: zCtc('Minimum CTC'),
    maxCtc: zCtc('Maximum CTC'),
  })
  .superRefine((values, context) => {
    if (values.maxCtc <= values.minCtc) {
      context.addIssue({
        code: 'custom',
        path: ['maxCtc'],
        message: 'Must be more than the minimum',
      });
    }
    if (values.designations.length > GRADE_LIMITS.designationsMax) {
      context.addIssue({
        code: 'custom',
        path: ['designations'],
        message: `At most ${GRADE_LIMITS.designationsMax} designations per band`,
      });
    }
    if (values.designations.some((item) => item.length > GRADE_LIMITS.designationMaxLength)) {
      context.addIssue({
        code: 'custom',
        path: ['designations'],
        message: `Keep each designation under ${GRADE_LIMITS.designationMaxLength} characters`,
      });
    }
  });

export type GradeFormInput = z.input<typeof gradeSchema>;
export type GradeFormValues = z.output<typeof gradeSchema>;
