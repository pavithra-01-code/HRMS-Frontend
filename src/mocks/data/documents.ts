import { addDays, subDays, subHours } from 'date-fns';

import type {
  DocumentCategory,
  EnvelopeStatus,
  FileKind,
  SignerStatus,
} from '@/modules/documents/constants/documents.constants';
import type { Envelope, HrDocument, Signer } from '@/modules/documents/types/documents.types';
import type { Employee } from '@/modules/employee/types/employee.types';
import { toISODate } from '@/utils/date/parseDate';

import { employeeAt, toEmployeeRef } from './employees';

export const HR_SIGNER_NAME = 'Priya Sharma';
const HR_AVATAR = `${import.meta.env.BASE_URL}mock/avatars/f10.webp`;
const KB = 1024;

interface DocumentTemplate {
  name: string;
  kind: FileKind;
  category: DocumentCategory;
  sizeKb: number;
  /** Index into the workforce; absent for company-wide files. */
  owner?: number;
  daysAgo: number;
  /** Days from today; negative means already expired. */
  expiresIn?: number;
}

const TEMPLATES: DocumentTemplate[] = [
  {
    name: 'Employee Handbook 2026.pdf',
    kind: 'PDF',
    category: 'POLICY',
    sizeKb: 2840,
    daysAgo: 64,
  },
  {
    name: 'Leave & Attendance Policy.pdf',
    kind: 'PDF',
    category: 'POLICY',
    sizeKb: 612,
    daysAgo: 64,
  },
  { name: 'POSH Policy.pdf', kind: 'PDF', category: 'POLICY', sizeKb: 488, daysAgo: 120 },
  { name: 'Code of Conduct 2026.pdf', kind: 'PDF', category: 'POLICY', sizeKb: 905, daysAgo: 30 },
  {
    name: 'Travel & Expense Policy.docx',
    kind: 'DOCX',
    category: 'POLICY',
    sizeKb: 214,
    daysAgo: 12,
  },
  {
    name: 'IT Acceptable Use Policy.pdf',
    kind: 'PDF',
    category: 'POLICY',
    sizeKb: 356,
    daysAgo: 210,
  },
  {
    name: 'Appointment letter.pdf',
    kind: 'PDF',
    category: 'LETTER',
    sizeKb: 182,
    owner: 0,
    daysAgo: 2,
  },
  {
    name: 'Appointment letter.pdf',
    kind: 'PDF',
    category: 'LETTER',
    sizeKb: 179,
    owner: 1,
    daysAgo: 5,
  },
  {
    name: 'Revised compensation letter.pdf',
    kind: 'PDF',
    category: 'LETTER',
    sizeKb: 146,
    owner: 7,
    daysAgo: 9,
  },
  {
    name: 'Experience letter.pdf',
    kind: 'PDF',
    category: 'LETTER',
    sizeKb: 128,
    owner: 19,
    daysAgo: 16,
  },
  {
    name: 'Employment agreement.pdf',
    kind: 'PDF',
    category: 'CONTRACT',
    sizeKb: 642,
    owner: 0,
    daysAgo: 2,
  },
  {
    name: 'Non-disclosure agreement.pdf',
    kind: 'PDF',
    category: 'CONTRACT',
    sizeKb: 318,
    owner: 2,
    daysAgo: 3,
  },
  {
    name: 'Consultant agreement.docx',
    kind: 'DOCX',
    category: 'CONTRACT',
    sizeKb: 274,
    owner: 11,
    daysAgo: 40,
    expiresIn: 21,
  },
  {
    name: 'Internship agreement.pdf',
    kind: 'PDF',
    category: 'CONTRACT',
    sizeKb: 233,
    owner: 23,
    daysAgo: 70,
    expiresIn: 46,
  },
  {
    name: 'Passport.jpg',
    kind: 'IMAGE',
    category: 'IDENTITY',
    sizeKb: 1240,
    owner: 4,
    daysAgo: 300,
    expiresIn: 18,
  },
  { name: 'PAN card.jpg', kind: 'IMAGE', category: 'IDENTITY', sizeKb: 640, owner: 0, daysAgo: 2 },
  {
    name: 'Aadhaar card.pdf',
    kind: 'PDF',
    category: 'IDENTITY',
    sizeKb: 410,
    owner: 1,
    daysAgo: 5,
  },
  {
    name: 'Work permit.pdf',
    kind: 'PDF',
    category: 'IDENTITY',
    sizeKb: 530,
    owner: 15,
    daysAgo: 380,
    expiresIn: -6,
  },
  {
    name: 'Driving licence.jpg',
    kind: 'IMAGE',
    category: 'IDENTITY',
    sizeKb: 880,
    owner: 9,
    daysAgo: 150,
    expiresIn: 240,
  },
  {
    name: 'Form 16 FY 2025-26.pdf',
    kind: 'PDF',
    category: 'PAYROLL',
    sizeKb: 220,
    owner: 7,
    daysAgo: 110,
  },
  {
    name: 'Form 16 FY 2025-26.pdf',
    kind: 'PDF',
    category: 'PAYROLL',
    sizeKb: 218,
    owner: 12,
    daysAgo: 110,
  },
  {
    name: 'Salary register September.xlsx',
    kind: 'XLSX',
    category: 'PAYROLL',
    sizeKb: 1460,
    daysAgo: 7,
  },
  {
    name: 'Investment declarations.xlsx',
    kind: 'XLSX',
    category: 'PAYROLL',
    sizeKb: 760,
    daysAgo: 25,
  },
  {
    name: 'Background verification report.pdf',
    kind: 'PDF',
    category: 'COMPLIANCE',
    sizeKb: 940,
    owner: 0,
    daysAgo: 1,
  },
  {
    name: 'PF nomination (Form 2).pdf',
    kind: 'PDF',
    category: 'COMPLIANCE',
    sizeKb: 190,
    owner: 1,
    daysAgo: 4,
  },
  {
    name: 'Shops & Establishment licence.pdf',
    kind: 'PDF',
    category: 'COMPLIANCE',
    sizeKb: 520,
    daysAgo: 340,
    expiresIn: 27,
  },
  {
    name: 'Fire safety certificate.pdf',
    kind: 'PDF',
    category: 'COMPLIANCE',
    sizeKb: 300,
    daysAgo: 200,
    expiresIn: 160,
  },
];

/** Most recent uploads first, as the library lists them. */
export function createDocuments(today = new Date()): HrDocument[] {
  const documents = TEMPLATES.map((template, index) => ({
    id: `doc-${index + 1}`,
    name: template.name,
    kind: template.kind,
    sizeBytes: template.sizeKb * KB,
    category: template.category,
    owner: template.owner === undefined ? undefined : toEmployeeRef(employeeAt(template.owner)),
    uploadedBy: HR_SIGNER_NAME,
    uploadedAt: subHours(subDays(today, template.daysAgo), index % 7).toISOString(),
    expiresOn:
      template.expiresIn === undefined ? undefined : toISODate(addDays(today, template.expiresIn)),
  }));
  return documents.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function employeeSigner(employee: Employee, status: SignerStatus, actedAt?: Date): Signer {
  return {
    id: employee.id,
    fullName: employee.fullName,
    avatarUrl: employee.avatarUrl,
    role: employee.designation,
    status,
    actedAt: actedAt?.toISOString(),
  };
}

export function hrSigner(status: SignerStatus, actedAt?: Date): Signer {
  return {
    id: 'user-hr',
    fullName: HR_SIGNER_NAME,
    avatarUrl: HR_AVATAR,
    role: 'HR Admin · countersignature',
    status,
    actedAt: actedAt?.toISOString(),
  };
}

interface EnvelopeTemplate {
  title: string;
  documentName: string;
  employee: number;
  status: EnvelopeStatus;
  employeeStatus: SignerStatus;
  hrStatus?: SignerStatus;
  sentDaysAgo: number;
  dueIn: number;
}

const ENVELOPES: EnvelopeTemplate[] = [
  {
    title: 'Appointment letter',
    documentName: 'Appointment letter.pdf',
    employee: 0,
    status: 'OUT_FOR_SIGNATURE',
    employeeStatus: 'VIEWED',
    hrStatus: 'PENDING',
    sentDaysAgo: 2,
    dueIn: 5,
  },
  {
    title: 'Employment agreement',
    documentName: 'Employment agreement.pdf',
    employee: 0,
    status: 'OUT_FOR_SIGNATURE',
    employeeStatus: 'PENDING',
    hrStatus: 'PENDING',
    sentDaysAgo: 2,
    dueIn: 5,
  },
  {
    title: 'Non-disclosure agreement',
    documentName: 'Non-disclosure agreement.pdf',
    employee: 2,
    status: 'OUT_FOR_SIGNATURE',
    employeeStatus: 'SIGNED',
    hrStatus: 'PENDING',
    sentDaysAgo: 3,
    dueIn: 4,
  },
  {
    title: 'Revised compensation letter',
    documentName: 'Revised compensation letter.pdf',
    employee: 7,
    status: 'OUT_FOR_SIGNATURE',
    employeeStatus: 'PENDING',
    sentDaysAgo: 9,
    dueIn: -2,
  },
  {
    title: 'Code of Conduct acknowledgement',
    documentName: 'Code of Conduct 2026.pdf',
    employee: 14,
    status: 'OUT_FOR_SIGNATURE',
    employeeStatus: 'VIEWED',
    sentDaysAgo: 6,
    dueIn: 1,
  },
  {
    title: 'Appointment letter',
    documentName: 'Appointment letter.pdf',
    employee: 1,
    status: 'COMPLETED',
    employeeStatus: 'SIGNED',
    hrStatus: 'SIGNED',
    sentDaysAgo: 5,
    dueIn: 2,
  },
  {
    title: 'Consultant agreement renewal',
    documentName: 'Consultant agreement.docx',
    employee: 11,
    status: 'COMPLETED',
    employeeStatus: 'SIGNED',
    hrStatus: 'SIGNED',
    sentDaysAgo: 12,
    dueIn: -5,
  },
  {
    title: 'Experience letter',
    documentName: 'Experience letter.pdf',
    employee: 19,
    status: 'COMPLETED',
    employeeStatus: 'SIGNED',
    sentDaysAgo: 16,
    dueIn: -9,
  },
  {
    title: 'Internship extension',
    documentName: 'Internship agreement.pdf',
    employee: 23,
    status: 'DECLINED',
    employeeStatus: 'DECLINED',
    hrStatus: 'PENDING',
    sentDaysAgo: 20,
    dueIn: -13,
  },
  {
    title: 'POSH policy acknowledgement',
    documentName: 'POSH Policy.pdf',
    employee: 30,
    status: 'EXPIRED',
    employeeStatus: 'PENDING',
    sentDaysAgo: 35,
    dueIn: -28,
  },
];

const SIGNER_EVENT: Record<SignerStatus, string | undefined> = {
  PENDING: undefined,
  VIEWED: 'viewed the document',
  SIGNED: 'signed',
  DECLINED: 'declined to sign',
};

export function createEnvelopes(today = new Date()): Envelope[] {
  return ENVELOPES.map((template, index) => {
    const employee = employeeAt(template.employee);
    const sentAt = subHours(subDays(today, template.sentDaysAgo), 3);
    const employeeActed = template.employeeStatus === 'PENDING' ? undefined : addDays(sentAt, 1);
    const hrActed =
      template.hrStatus && template.hrStatus !== 'PENDING' ? addDays(sentAt, 2) : undefined;
    const signers = [employeeSigner(employee, template.employeeStatus, employeeActed)];
    if (template.hrStatus) signers.push(hrSigner(template.hrStatus, hrActed));

    const events = [{ at: sentAt.toISOString(), label: `Sent by ${HR_SIGNER_NAME}` }];
    for (const signer of signers) {
      const action = SIGNER_EVENT[signer.status];
      if (action && signer.actedAt) {
        events.push({ at: signer.actedAt, label: `${signer.fullName} ${action}` });
      }
    }
    if (template.status === 'EXPIRED') {
      events.push({
        at: addDays(today, template.dueIn).toISOString(),
        label: 'Request expired before everyone signed',
      });
    }

    return {
      id: `env-${index + 1}`,
      title: `${template.title} · ${employee.fullName}`,
      documentName: template.documentName,
      sentBy: HR_SIGNER_NAME,
      sentAt: sentAt.toISOString(),
      dueOn: toISODate(addDays(today, template.dueIn)),
      status: template.status,
      signers,
      events: events.sort((a, b) => a.at.localeCompare(b.at)),
    };
  });
}
