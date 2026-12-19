import { addWeeks, isValid, parse } from 'date-fns';

import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';
import { toCsv } from '@/utils/export/exportCsv';

import { EMPLOYMENT_TYPE_LABELS, EMPLOYMENT_TYPES } from '../constants/employee.constants';
import { IMPORT_FIELDS, type ImportFieldKey } from '../constants/lifecycle.constants';
import { baseEmployeeSchema, type EmployeeFormValues } from '../schemas/employee.schema';

/** Column index in the uploaded file for each import field. */
export type ColumnMapping = Partial<Record<ImportFieldKey, number>>;

export interface ImportRow {
  /** Line number in the file, counting the header as line 1. */
  line: number;
  values: Record<ImportFieldKey, string>;
  employee?: EmployeeFormValues;
  errors: string[];
}

const DATE_FORMATS = ['yyyy-MM-dd', 'dd/MM/yyyy', 'dd-MM-yyyy', 'd MMM yyyy'];
const TEMPLATE_EXAMPLES: Array<Omit<Record<ImportFieldKey, string>, 'dateOfJoining'>> = [
  {
    firstName: 'Meera',
    lastName: 'Iyer',
    workEmail: 'meera.iyer@demo.com',
    department: 'Engineering',
    designation: 'Software Engineer',
    employmentType: 'Full-time',
    phone: '+919876543210',
  },
  {
    firstName: 'Kabir',
    lastName: 'Sethi',
    workEmail: 'kabir.sethi@demo.com',
    department: 'Sales',
    designation: 'Account Executive',
    employmentType: 'Contract',
    phone: '',
  },
];

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

export function importTemplateCsv(today = new Date()): string {
  const examples = TEMPLATE_EXAMPLES.map((example, index) => ({
    ...example,
    dateOfJoining: toISODate(addWeeks(today, (index + 1) * 2)),
  }));
  return toCsv(
    examples,
    IMPORT_FIELDS.map((field) => ({ header: field.label, value: (row) => row[field.key] })),
  );
}

/** Matches file headers to fields by label or key, ignoring case, spaces and punctuation. */
export function autoMapColumns(headers: readonly string[]): ColumnMapping {
  const normalised = headers.map(normalise);
  const mapping: ColumnMapping = {};
  for (const field of IMPORT_FIELDS) {
    const index = normalised.findIndex(
      (header) => header === normalise(field.label) || header === normalise(field.key),
    );
    if (index >= 0) mapping[field.key] = index;
  }
  return mapping;
}

function toDate(value: string): string {
  for (const format of DATE_FORMATS) {
    const date = parse(value, format, new Date());
    if (isValid(date)) return toISODate(date);
  }
  return value;
}

function toEmploymentType(value: string) {
  const key = normalise(value);
  return EMPLOYMENT_TYPES.find(
    (type) => normalise(type) === key || normalise(EMPLOYMENT_TYPE_LABELS[type]) === key,
  );
}

/** Maps each data row onto the fields and validates it with the same schema as the form. */
export function validateImportRows(
  rows: readonly string[][],
  mapping: ColumnMapping,
  departments: readonly Option[],
): ImportRow[] {
  const seenEmails = new Set<string>();

  return rows.map((cells, index) => {
    const values = Object.fromEntries(
      IMPORT_FIELDS.map((field) => {
        const column = mapping[field.key];
        return [field.key, column === undefined ? '' : (cells[column] ?? '').trim()];
      }),
    ) as Record<ImportFieldKey, string>;
    const errors: string[] = [];

    const department = departments.find(
      (option) => normalise(option.label) === normalise(values.department),
    );
    if (values.department && !department) errors.push(`Unknown department “${values.department}”`);

    const result = baseEmployeeSchema.safeParse({
      firstName: values.firstName,
      lastName: values.lastName,
      workEmail: values.workEmail,
      phone: values.phone.replace(/[\s()-]/g, '') || undefined,
      departmentId: department?.value ?? '',
      designation: values.designation,
      employmentType: toEmploymentType(values.employmentType),
      status: 'PROBATION',
      dateOfJoining: toDate(values.dateOfJoining),
    });
    if (!result.success) {
      const skipDepartment = values.department !== '';
      errors.push(
        ...result.error.issues
          .filter((issue) => !(skipDepartment && issue.path[0] === 'departmentId'))
          .map((issue) => issue.message),
      );
    }

    const email = values.workEmail.toLowerCase();
    if (email && seenEmails.has(email)) errors.push('Work email appears earlier in the file');
    seenEmails.add(email);

    return {
      line: index + 2,
      values,
      errors,
      employee:
        errors.length === 0 && result.success ? { ...result.data, customFields: {} } : undefined,
    };
  });
}
