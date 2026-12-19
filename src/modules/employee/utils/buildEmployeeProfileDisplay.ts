import type { StatusTone } from '@/components/common/StatusBadge';

import {
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_META,
} from '../constants/employee.constants';
import {
  EMPLOYEE_PROFILE_NAV,
  PROFILE_COMPLETION_DEMO,
} from '../constants/employeeProfile.constants';
import type { Employee } from '../types/employee.types';

export interface ProfileField {
  label: string;
  value: string;
  /** Span full row in a 3-column grid. */
  colSpan?: 2 | 3;
}

export interface ProfileFieldGroup {
  title: string;
  fields: ProfileField[];
}

export interface EmployeeProfileDisplay {
  fullName: string;
  avatarUrl?: string;
  subtitle: string;
  code: string;
  joined: string;
  reportingTo: string;
  statusLabel: string;
  statusTone: StatusTone;
  employmentLabel: string;
  mfaEnabled: boolean;
  completionPercent: number;
  nav: typeof EMPLOYEE_PROFILE_NAV;
  personal: ProfileFieldGroup[];
  professional: ProfileFieldGroup[];
  identity: ProfileFieldGroup[];
  family: ProfileFieldGroup[];
  references: ProfileFieldGroup[];
  experience: ProfileFieldGroup[];
  education: ProfileFieldGroup[];
  skills: ProfileFieldGroup[];
  training: ProfileFieldGroup[];
  bank: ProfileFieldGroup[];
  documents: ProfileFieldGroup[];
  emergency: ProfileFieldGroup[];
  history: ProfileFieldGroup[];
}

export interface ProfileDisplayOptions {
  employee: Employee | null;
  fallbackName: string;
  fallbackEmail?: string;
  fallbackAvatar?: string;
  formatDate: (iso: string) => string;
  /** When true, fill gaps with demo copy from the E-12 reference. */
  demoFill?: boolean;
}

const DEMO = {
  mobile: '+91 98400 12345',
  personalEmail: 'kishore.s@personal.com',
  dob: '14/02/1990',
  gender: 'Male',
  maritalStatus: 'Married',
  bloodGroup: 'O+',
  nationality: 'Indian',
  presentAddress: 'No. 12, 3rd Cross Street, Velachery',
  presentCity: 'Chennai',
  presentState: 'Tamil Nadu, India',
  presentPin: '600042',
  permanentNote: 'Same as present address',
  permanentCity: 'Chennai',
  permanentPin: '600042',
  code: 'ATM-IT075',
  joined: '31/07/2026',
  pan: 'ABCPK1234F',
  aadhaar: 'XXXX-XXXX-4521',
  passport: '—',
  bankName: 'HDFC Bank',
  account: 'XXXXXX4521',
  ifsc: 'HDFC0001234',
  pfUan: '100123456789',
};

function orDemo(value: string | undefined, demo: string, demoFill: boolean) {
  if (value?.trim()) return value;
  return demoFill ? demo : '—';
}

/** View model for the shared employee profile layout. */
export function buildEmployeeProfileDisplay({
  employee,
  fallbackName,
  fallbackEmail,
  fallbackAvatar,
  formatDate,
  demoFill = false,
}: ProfileDisplayOptions): EmployeeProfileDisplay {
  const custom = employee?.customFields ?? {};
  const customText = (key: string) => {
    const value = custom[key];
    return typeof value === 'string' && value.trim() ? value : '';
  };
  const fullName = employee?.fullName ?? fallbackName;
  const designation = employee?.designation ?? (demoFill ? 'Software Engineer' : '—');
  const entityLine = [
    customText('legalEntityName') || customText('organization') || employee?.departmentName,
    customText('location'),
  ]
    .filter(Boolean)
    .join(' — ') || (demoFill ? 'Aetram Infotech — Chennai' : employee?.departmentName ?? '—');
  const subtitle = `${designation} · ${entityLine}`;

  const code = employee?.code ?? (demoFill ? DEMO.code : '—');
  const joined = employee ? formatDate(employee.dateOfJoining) : demoFill ? DEMO.joined : '—';
  const reportingTo = customText('reportingManagerName') || (demoFill ? '—' : '—');

  const statusMeta = employee
    ? EMPLOYEE_STATUS_META[employee.status]
    : demoFill
      ? EMPLOYEE_STATUS_META.ACTIVE
      : { label: '—', tone: 'neutral' as const };
  const statusLabel = statusMeta.label;
  const statusTone = statusMeta.tone;
  const employmentLabel = employee
    ? EMPLOYMENT_TYPE_LABELS[employee.employmentType]
    : demoFill
      ? 'Full-time'
      : '—';

  const workEmail = employee?.workEmail ?? fallbackEmail ?? '—';
  const mobile = orDemo(employee?.phone, DEMO.mobile, demoFill);
  const personalEmail = orDemo(employee?.personalEmail, DEMO.personalEmail, demoFill);
  const bloodGroup = orDemo(employee?.bloodGroup, DEMO.bloodGroup, demoFill);

  const workMode = employee?.workMode ? WORK_MODE_META[employee.workMode].label : demoFill ? 'Onsite Work' : '—';

  const personal: ProfileFieldGroup[] = [
    {
      title: 'Contact',
      fields: [
        { label: 'Full name', value: fullName },
        { label: 'Email', value: workEmail },
        { label: 'Mobile', value: mobile },
        { label: 'Date of birth', value: demoFill ? DEMO.dob : '—' },
        { label: 'Gender', value: customText('gender') || (demoFill ? DEMO.gender : '—') },
        { label: 'Marital status', value: demoFill ? DEMO.maritalStatus : '—' },
        { label: 'Blood group', value: bloodGroup },
        { label: 'Nationality', value: demoFill ? DEMO.nationality : '—' },
        { label: 'Personal email', value: personalEmail },
      ],
    },
    {
      title: 'Present address',
      fields: [
        { label: 'Address', value: demoFill ? DEMO.presentAddress : '—', colSpan: 3 },
        { label: 'City', value: demoFill ? DEMO.presentCity : '—' },
        { label: 'State / country', value: demoFill ? DEMO.presentState : '—', colSpan: 2 },
      ],
    },
    {
      title: 'Permanent address',
      fields: [
        { label: 'Address', value: demoFill ? DEMO.permanentNote : '—', colSpan: 3 },
        { label: 'City', value: demoFill ? DEMO.permanentCity : '—' },
        { label: 'Pin code', value: demoFill ? DEMO.permanentPin : '—', colSpan: 2 },
      ],
    },
  ];

  const professional: ProfileFieldGroup[] = [
    {
      title: 'Role',
      fields: [
        { label: 'Designation', value: designation },
        { label: 'Department', value: employee?.departmentName ?? (demoFill ? 'Engineering' : '—') },
        { label: 'Work email', value: workEmail },
        { label: 'Employment type', value: employmentLabel },
        { label: 'Work mode', value: workMode },
        { label: 'Employee code', value: code },
        { label: 'Date of joining', value: joined },
        { label: 'Reporting to', value: reportingTo },
      ],
    },
  ];

  const identity: ProfileFieldGroup[] = [
    {
      title: 'Government IDs',
      fields: [
        { label: 'PAN', value: demoFill ? DEMO.pan : '—' },
        { label: 'Aadhaar', value: demoFill ? DEMO.aadhaar : '—' },
        { label: 'Passport', value: DEMO.passport },
      ],
    },
  ];

  const family: ProfileFieldGroup[] = [
    {
      title: 'Dependents',
      fields: demoFill
        ? [
            { label: 'Spouse', value: 'Priya S · DOB 12/08/1992' },
            { label: 'Child', value: 'Arun S · DOB 05/03/2018' },
          ]
        : [{ label: 'Dependents', value: '—', colSpan: 3 }],
    },
  ];

  const references: ProfileFieldGroup[] = [
    {
      title: 'Professional references',
      fields: demoFill
        ? []
        : [{ label: 'References', value: 'None on record', colSpan: 3 }],
    },
  ];

  const experience: ProfileFieldGroup[] = [
    {
      title: 'Prior roles',
      fields: demoFill
        ? [
            {
              label: 'Previous employer',
              value: 'TechNova Pvt Ltd · Senior Developer · 2018–2024',
              colSpan: 3,
            },
          ]
        : [{ label: 'Work experience', value: '—', colSpan: 3 }],
    },
  ];

  const education: ProfileFieldGroup[] = [
    {
      title: 'Qualifications',
      fields: demoFill
        ? [
            { label: 'Degree', value: 'B.E. Computer Science', colSpan: 2 },
            { label: 'Institution', value: 'Anna University · 2014' },
          ]
        : [{ label: 'Education', value: '—', colSpan: 3 }],
    },
  ];

  const skills: ProfileFieldGroup[] = [
    {
      title: 'Skills',
      fields: demoFill
        ? [
            { label: 'Primary', value: 'React, TypeScript, Node.js', colSpan: 3 },
            { label: 'Secondary', value: 'PostgreSQL, AWS, System design', colSpan: 3 },
          ]
        : [{ label: 'Skills', value: '—', colSpan: 3 }],
    },
  ];

  const training: ProfileFieldGroup[] = [
    {
      title: 'Certifications',
      fields: demoFill
        ? [
            { label: 'Due', value: 'POSH refresher · Oct 31, 2026', colSpan: 3 },
            { label: 'Completed', value: 'ISO 27001 awareness · Aug 2025', colSpan: 3 },
          ]
        : [{ label: 'Training', value: '—', colSpan: 3 }],
    },
  ];

  const bank: ProfileFieldGroup[] = [
    {
      title: 'Payout & tax',
      fields: [
        { label: 'Bank name', value: demoFill ? DEMO.bankName : '—' },
        { label: 'Account number', value: demoFill ? DEMO.account : '—' },
        { label: 'IFSC', value: demoFill ? DEMO.ifsc : '—' },
        { label: 'PF UAN', value: demoFill ? DEMO.pfUan : '—', colSpan: 2 },
      ],
    },
  ];

  const documents: ProfileFieldGroup[] = [
    {
      title: 'On file',
      fields: demoFill
        ? [
            { label: 'Identity', value: 'Aadhaar · verified', colSpan: 2 },
            { label: 'Contract', value: 'Appointment letter · signed', colSpan: 2 },
          ]
        : [{ label: 'Documents', value: 'Open Documents to upload files', colSpan: 3 }],
    },
  ];

  const emergency: ProfileFieldGroup[] = [
    {
      title: 'Contacts',
      fields: demoFill
        ? [
            { label: 'Primary', value: 'Priya S (Spouse) · +91 98400 12346', colSpan: 3 },
            { label: 'Secondary', value: 'Ravi S (Brother) · +91 98400 12347', colSpan: 3 },
          ]
        : [{ label: 'Emergency contacts', value: '—', colSpan: 3 }],
    },
  ];

  const history: ProfileFieldGroup[] = [
    {
      title: 'Recent changes',
      fields: demoFill
        ? [
            { label: 'Jul 2026', value: 'Joined · Software Engineer', colSpan: 3 },
            { label: 'Sep 2026', value: 'Mobile number updated (pending HR)', colSpan: 3 },
          ]
        : [{ label: 'History', value: 'No audit entries on this preview', colSpan: 3 }],
    },
  ];

  return {
    fullName,
    avatarUrl: employee?.avatarUrl ?? fallbackAvatar,
    subtitle,
    code,
    joined,
    reportingTo,
    statusLabel,
    statusTone,
    employmentLabel,
    mfaEnabled: demoFill,
    completionPercent: PROFILE_COMPLETION_DEMO,
    nav: EMPLOYEE_PROFILE_NAV,
    personal,
    professional,
    identity,
    family,
    references,
    experience,
    education,
    skills,
    training,
    bank,
    documents,
    emergency,
    history,
  };
}
