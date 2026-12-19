import { escapeHtml } from '@/utils/export/exportPdf';

export type LetterFieldType = 'text' | 'email' | 'date' | 'textarea';

export interface LetterField {
  key: string;
  label: string;
  type: LetterFieldType;
  required?: boolean;
  section: string;
}

export interface LetterTemplate {
  id: string;
  name: string;
  path: string;
  fields: readonly LetterField[];
  pages: (values: Readonly<Record<string, string>>) => readonly string[];
}

const EMPLOYEE = 'Employee details';
const ROLE = 'Role';
const PAY = 'Compensation';
const LETTER = 'Letter';

const name: LetterField = {
  key: 'employeeName',
  label: 'Employee Name',
  type: 'text',
  required: true,
  section: EMPLOYEE,
};
const code: LetterField = {
  key: 'employeeCode',
  label: 'Employee ID',
  type: 'text',
  required: true,
  section: EMPLOYEE,
};
const email: LetterField = {
  key: 'workEmail',
  label: 'Work email',
  type: 'email',
  required: true,
  section: EMPLOYEE,
};
const designation: LetterField = {
  key: 'designation',
  label: 'Designation',
  type: 'text',
  required: true,
  section: ROLE,
};
const department: LetterField = {
  key: 'department',
  label: 'Department',
  type: 'text',
  required: true,
  section: ROLE,
};
const joining: LetterField = {
  key: 'joiningDate',
  label: 'Joining Date',
  type: 'date',
  required: true,
  section: ROLE,
};
const manager: LetterField = {
  key: 'reportingManager',
  label: 'Reporting Manager',
  type: 'text',
  section: ROLE,
};
const letterDate: LetterField = {
  key: 'letterDate',
  label: 'Letter date',
  type: 'date',
  required: true,
  section: LETTER,
};
const signatory: LetterField = {
  key: 'signatory',
  label: 'Signatory',
  type: 'text',
  required: true,
  section: LETTER,
};

const fill = (html: string, values: Readonly<Record<string, string>>) =>
  html.replace(/\{\{(\w+)\}\}/g, (_, key: string) => escapeHtml(values[key] ?? ''));

const meta = `<p class="muted" style="text-align:right">{{companyName}}<br>{{letterDate}}</p>`;
const regards = `<p>Warm regards,</p><p><strong>{{signatory}}</strong><br><span class="muted">People Operations, {{companyName}}</span></p>`;

function letter(
  id: string,
  title: string,
  fields: readonly LetterField[],
  pages: (values: Readonly<Record<string, string>>) => readonly string[],
): LetterTemplate {
  return { id, name: title, path: `/documents/letters/${id}`, fields, pages };
}

export const LETTER_TEMPLATES: readonly LetterTemplate[] = [
  letter(
    'offer',
    'Offer letter',
    [
      name,
      code,
      email,
      { key: 'jobTitle', label: 'Designation', type: 'text', required: true, section: ROLE },
      department,
      { key: 'location', label: 'Location', type: 'text', required: true, section: ROLE },
      manager,
      { key: 'grade', label: 'Grade', type: 'text', section: ROLE },
      { key: 'ctc', label: 'Annual CTC', type: 'text', required: true, section: PAY },
      joining,
      { key: 'basicPay', label: 'Basic pay (monthly)', type: 'text', section: PAY },
      { key: 'houseRent', label: 'House rent (monthly)', type: 'text', section: PAY },
      { key: 'specialAllowance', label: 'Special allowance (monthly)', type: 'text', section: PAY },
      letterDate,
      {
        key: 'expiryDate',
        label: 'Offer valid until',
        type: 'date',
        required: true,
        section: LETTER,
      },
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p class="muted" style="font-size:11px;letter-spacing:.04em;text-transform:uppercase">Private &amp; confidential</p>
<p>Dear {{employeeName}},</p>
<p>We are delighted to offer you the position of <strong>{{jobTitle}}</strong> in our {{department}} team at {{companyName}}, based in {{location}}. You will report to {{reportingManager}}, at grade {{grade}}.</p>
<p>Your annual cost to company will be <strong>{{ctc}}</strong>, structured as set out in Annexure A. We look forward to welcoming you on <strong>{{joiningDate}}</strong>.</p>
<p>Please accept this offer by {{expiryDate}}. This offer is subject to satisfactory background verification and the terms of your employment agreement. Your employee id will be {{employeeCode}}.</p>
${regards}`,
        values,
      ),
      fill(
        `<h2>Annexure A · Compensation structure</h2>
<p class="muted">{{employeeName}} · {{jobTitle}} · {{employeeCode}}</p>
<table><thead><tr><th>Component</th><th class="num">Monthly</th></tr></thead><tbody>
<tr><td>Basic pay</td><td class="num">{{basicPay}}</td></tr>
<tr><td>House rent allowance</td><td class="num">{{houseRent}}</td></tr>
<tr><td>Special allowance</td><td class="num">{{specialAllowance}}</td></tr>
<tr><td><strong>Annual cost to company</strong></td><td class="num"><strong>{{ctc}}</strong></td></tr>
</tbody></table>`,
        values,
      ),
    ],
  ),
  letter(
    'appointment',
    'Appointment letter',
    [
      name,
      code,
      email,
      designation,
      department,
      { key: 'location', label: 'Location', type: 'text', required: true, section: ROLE },
      manager,
      joining,
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>We are pleased to appoint you as <strong>{{designation}}</strong> in the {{department}} department of {{companyName}}, based in {{location}}. Your employee id is {{employeeCode}} and you will report to {{reportingManager}}.</p>
<p>Your appointment takes effect on <strong>{{joiningDate}}</strong>. The terms of your employment agreement apply from that date.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'experience',
    'Experience letter',
    [
      name,
      code,
      email,
      designation,
      department,
      joining,
      {
        key: 'lastWorkingDay',
        label: 'Last working day',
        type: 'date',
        required: true,
        section: ROLE,
      },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>To whom it may concern,</p>
<p>This is to certify that <strong>{{employeeName}}</strong> ({{employeeCode}}) was employed with {{companyName}} as {{designation}} in {{department}}.</p>
<p>{{employeeName}} joined on {{joiningDate}} and worked with us until {{lastWorkingDay}}. We wish {{employeeName}} well.</p>
${regards}`,
        values,
      ),
      fill(
        `<h2>Employment particulars</h2>
<table>
<tr><th>Employee</th><td>{{employeeName}}</td></tr>
<tr><th>Employee ID</th><td>{{employeeCode}}</td></tr>
<tr><th>Designation</th><td>{{designation}}</td></tr>
<tr><th>Department</th><td>{{department}}</td></tr>
<tr><th>Joined</th><td>{{joiningDate}}</td></tr>
<tr><th>Last working day</th><td>{{lastWorkingDay}}</td></tr>
</table>`,
        values,
      ),
    ],
  ),
  letter(
    'relieving',
    'Relieving letter',
    [
      name,
      code,
      email,
      designation,
      department,
      joining,
      {
        key: 'lastWorkingDay',
        label: 'Last working day',
        type: 'date',
        required: true,
        section: ROLE,
      },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>This confirms that you are relieved from your duties at {{companyName}} at the close of <strong>{{lastWorkingDay}}</strong>.</p>
<p>You worked as {{designation}} in {{department}} ({{employeeCode}}) from {{joiningDate}}. We wish you well in your future endeavours.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'promotion',
    'Promotion letter',
    [
      name,
      code,
      email,
      {
        key: 'currentDesignation',
        label: 'Current designation',
        type: 'text',
        required: true,
        section: ROLE,
      },
      {
        key: 'newDesignation',
        label: 'New designation',
        type: 'text',
        required: true,
        section: ROLE,
      },
      department,
      {
        key: 'effectiveDate',
        label: 'Effective date',
        type: 'date',
        required: true,
        section: ROLE,
      },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>We are pleased to promote you from {{currentDesignation}} to <strong>{{newDesignation}}</strong> in {{department}}, effective <strong>{{effectiveDate}}</strong>.</p>
<p>Your employee id remains {{employeeCode}}. All other terms of your employment continue unless you are told otherwise in writing.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'salary-revision',
    'Salary revision letter',
    [
      name,
      code,
      email,
      designation,
      department,
      {
        key: 'currentSalary',
        label: 'Current annual salary',
        type: 'text',
        required: true,
        section: PAY,
      },
      {
        key: 'revisedSalary',
        label: 'Revised annual salary',
        type: 'text',
        required: true,
        section: PAY,
      },
      { key: 'effectiveDate', label: 'Effective date', type: 'date', required: true, section: PAY },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>Your annual salary as {{designation}} in {{department}} is revised from {{currentSalary}} to <strong>{{revisedSalary}}</strong>, effective <strong>{{effectiveDate}}</strong>.</p>
<p>The revised structure is set out on the following page. Your employee id is {{employeeCode}}.</p>
${regards}`,
        values,
      ),
      fill(
        `<h2>Salary revision</h2>
<table>
<tr><th>Employee</th><td>{{employeeName}} ({{employeeCode}})</td></tr>
<tr><th>Designation</th><td>{{designation}}</td></tr>
<tr><th>Department</th><td>{{department}}</td></tr>
<tr><th>Current annual salary</th><td>{{currentSalary}}</td></tr>
<tr><th>Revised annual salary</th><td><strong>{{revisedSalary}}</strong></td></tr>
<tr><th>Effective</th><td>{{effectiveDate}}</td></tr>
</table>`,
        values,
      ),
    ],
  ),
  letter(
    'warning',
    'Warning letter',
    [
      name,
      code,
      email,
      designation,
      department,
      {
        key: 'subject',
        label: 'Subject of warning',
        type: 'text',
        required: true,
        section: LETTER,
      },
      { key: 'details', label: 'Details', type: 'textarea', required: true, section: LETTER },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>This letter records a warning regarding <strong>{{subject}}</strong>. You are employed as {{designation}} in {{department}} ({{employeeCode}}).</p>
<p>{{details}}</p>
<p>Please treat this as a formal warning and discuss any clarification with your manager.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'increment',
    'Increment letter',
    [
      name,
      code,
      email,
      designation,
      department,
      {
        key: 'currentSalary',
        label: 'Current annual salary',
        type: 'text',
        required: true,
        section: PAY,
      },
      {
        key: 'revisedSalary',
        label: 'Revised annual salary',
        type: 'text',
        required: true,
        section: PAY,
      },
      { key: 'effectiveDate', label: 'Effective date', type: 'date', required: true, section: PAY },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>We are pleased to increase your annual salary as {{designation}}, {{department}}, from {{currentSalary}} to <strong>{{revisedSalary}}</strong> with effect from <strong>{{effectiveDate}}</strong>.</p>
<p>Your employee id is {{employeeCode}}. Other terms of employment are unchanged.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'transfer',
    'Transfer letter',
    [
      name,
      code,
      email,
      designation,
      {
        key: 'fromDepartment',
        label: 'From department',
        type: 'text',
        required: true,
        section: ROLE,
      },
      { key: 'toDepartment', label: 'To department', type: 'text', required: true, section: ROLE },
      { key: 'toLocation', label: 'New location', type: 'text', required: true, section: ROLE },
      {
        key: 'effectiveDate',
        label: 'Effective date',
        type: 'date',
        required: true,
        section: ROLE,
      },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>You are transferred from {{fromDepartment}} to <strong>{{toDepartment}}</strong> at {{toLocation}}, effective <strong>{{effectiveDate}}</strong>. Your designation remains {{designation}} and your employee id remains {{employeeCode}}.</p>
<p>Please complete your handover before the effective date.</p>
${regards}`,
        values,
      ),
    ],
  ),
  letter(
    'confirmation',
    'Confirmation letter',
    [
      name,
      code,
      email,
      designation,
      department,
      joining,
      {
        key: 'confirmationDate',
        label: 'Confirmation date',
        type: 'date',
        required: true,
        section: ROLE,
      },
      letterDate,
      signatory,
    ],
    (values) => [
      fill(
        `${meta}
<p>Dear {{employeeName}},</p>
<p>We are pleased to confirm your employment as <strong>{{designation}}</strong> in {{department}} with effect from <strong>{{confirmationDate}}</strong>.</p>
<p>You joined {{companyName}} on {{joiningDate}}. Your employee id is {{employeeCode}}.</p>
${regards}`,
        values,
      ),
    ],
  ),
];

const BY_PATH = new Map(LETTER_TEMPLATES.map((template) => [template.path, template]));

export function templateByPath(pathname: string) {
  return BY_PATH.get(pathname);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLetter(template: LetterTemplate, raw: Readonly<Record<string, string>>) {
  const errors: Record<string, string> = {};
  for (const field of template.fields) {
    const value = raw[field.key]?.trim() ?? '';
    if (field.required && value.length === 0) errors[field.key] = `${field.label} is required`;
    else if (field.type === 'email' && value.length > 0 && !EMAIL_PATTERN.test(value)) {
      errors[field.key] = `${field.label} must be an email`;
    }
  }
  return errors;
}

/** Display strings substituted into the template. Date fields use the app date format. */
export function letterValues(
  template: LetterTemplate,
  raw: Readonly<Record<string, string>>,
  companyName: string,
  formatDate: (value: string) => string,
) {
  const values: Record<string, string> = { companyName };
  for (const field of template.fields) {
    const value = raw[field.key]?.trim() ?? '';
    values[field.key] = field.type === 'date' && value.length > 0 ? formatDate(value) : value;
  }
  return values;
}

export function letterHtml(template: LetterTemplate, values: Readonly<Record<string, string>>) {
  return template.pages(values);
}

/** All pages, with a break before every page after the first, for one PDF. */
export function letterDocumentHtml(pages: readonly string[]) {
  return pages
    .map((page, index) => (index === 0 ? page : `<div style="break-before:page">${page}</div>`))
    .join('');
}

export function letterPlainText(pages: readonly string[]) {
  return pages
    .map((page) =>
      page
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<\/tr>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&nbsp;/g, ' '),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
