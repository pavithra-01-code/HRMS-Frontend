import {
  Award,
  Banknote,
  Briefcase,
  Contact,
  FileText,
  GraduationCap,
  History,
  IdCard,
  Lightbulb,
  Users,
  UserRound,
  UserStar,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type ProfileFieldType =
  | 'text'
  | 'date'
  | 'number'
  | 'email'
  | 'url'
  | 'file'
  | 'textarea'
  | 'checkbox'
  | 'select';

export type ProfileFieldDef = {
  id: string;
  label: string;
  type: ProfileFieldType;
  required?: boolean;
  options?: string[];
  wide?: boolean;
  hint?: string;
  placeholder?: string;
};

export type ProfileColumn = {
  label: string;
  key: string;
  kind?: 'date' | 'bool' | 'file' | 'end';
};

export type RecordSection = {
  key: string;
  title: string;
  empty: string;
  hint: string;
  dialogHint: string;
  columns: ProfileColumn[];
  fields: ProfileFieldDef[];
};

export type ProfileTab = {
  id: string;
  label: string;
  icon: LucideIcon;
  record?: boolean;
};

export const recordSections: RecordSection[] = [
  {
    key: 'dependents',
    title: 'Dependent',
    empty: 'No family or dependent records yet.',
    hint: 'Add spouse, children or other dependents HR should know about.',
    dialogHint: 'Used for insurance, nomination and family records.',
    columns: [
      { label: 'Name', key: 'dependentName' },
      { label: 'Relationship', key: 'relationship' },
      { label: 'Date of birth', key: 'dateOfBirth', kind: 'date' },
      { label: 'Nominee', key: 'isNominee', kind: 'bool' },
    ],
    fields: [
      { id: 'dependentName', label: 'Dependent name', type: 'text', required: true, placeholder: 'Full name' },
      { id: 'relationship', label: 'Relationship', type: 'text', required: true, placeholder: 'e.g. Spouse' },
      { id: 'dateOfBirth', label: 'Date of birth', type: 'date', placeholder: 'Select date of birth' },
      { id: 'gender', label: 'Gender', type: 'select', options: ['', 'Male', 'Female', 'Other'] },
      { id: 'contactPhone', label: 'Contact phone', type: 'text', placeholder: '10-digit mobile' },
      { id: 'isNominee', label: 'Nominee', type: 'checkbox', wide: true, hint: 'Include this person as a nominee.' },
    ],
  },
  {
    key: 'references',
    title: 'Reference',
    empty: 'No references on file.',
    hint: 'Add professional or personal references.',
    dialogHint: 'Someone HR can contact about your work or character.',
    columns: [
      { label: 'Type', key: 'referenceType' },
      { label: 'Name', key: 'referenceName' },
      { label: 'Organization', key: 'organization' },
      { label: 'Phone', key: 'phone' },
    ],
    fields: [
      {
        id: 'referenceType',
        label: 'Reference type',
        type: 'select',
        options: ['Professional', 'Personal'],
        required: true,
      },
      { id: 'referenceName', label: 'Reference name', type: 'text', required: true, placeholder: 'Full name' },
      { id: 'organization', label: 'Organization', type: 'text', placeholder: 'Company name' },
      { id: 'designation', label: 'Designation', type: 'text', placeholder: 'e.g. Manager' },
      { id: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '10-digit mobile' },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'name@email.com' },
      { id: 'yearsKnown', label: 'Years known', type: 'number', placeholder: 'e.g. 3' },
    ],
  },
  {
    key: 'experience',
    title: 'Work experience',
    empty: 'No work experience records yet.',
    hint: 'Add previous employers so your history is complete.',
    dialogHint: 'Previous roles, dates and a short description of what you did.',
    columns: [
      { label: 'Company', key: 'companyName' },
      { label: 'Job title', key: 'jobTitle' },
      { label: 'From', key: 'startDate', kind: 'date' },
      { label: 'To', key: 'endDate', kind: 'end' },
    ],
    fields: [
      { id: 'companyName', label: 'Company name', type: 'text', required: true, placeholder: 'Previous employer' },
      { id: 'jobTitle', label: 'Job title', type: 'text', required: true, placeholder: 'e.g. Analyst' },
      { id: 'startDate', label: 'From date', type: 'date', required: true, placeholder: 'Select start date' },
      { id: 'endDate', label: 'To date', type: 'date', placeholder: 'Select end date' },
      { id: 'isCurrent', label: 'Current job', type: 'checkbox', wide: true, hint: 'I still work here.' },
      { id: 'lastCtc', label: 'Last CTC', type: 'number', placeholder: 'Annual CTC' },
      { id: 'reasonForLeaving', label: 'Reason for leaving', type: 'text', placeholder: 'e.g. Career growth' },
      { id: 'documentUrl', label: 'Experience document URL', type: 'url', placeholder: 'https://' },
      { id: 'responsibilities', label: 'Job description', type: 'textarea', wide: true, placeholder: 'What you did in this role' },
    ],
  },
  {
    key: 'education',
    title: 'Education',
    empty: 'No education records yet.',
    hint: 'Add degrees and diplomas.',
    dialogHint: 'Your highest and other qualifications.',
    columns: [
      { label: 'Qualification', key: 'qualification' },
      { label: 'Institution', key: 'institution' },
      { label: 'Specialization', key: 'fieldOfStudy' },
      { label: 'Completion', key: 'endYear' },
    ],
    fields: [
      { id: 'qualification', label: 'Degree / diploma', type: 'text', required: true, placeholder: 'e.g. B.E.' },
      { id: 'institution', label: 'Institute name', type: 'text', required: true, placeholder: 'College or university' },
      { id: 'fieldOfStudy', label: 'Specialization', type: 'text', placeholder: 'e.g. Computer Science' },
      { id: 'startYear', label: 'Start year', type: 'number', placeholder: 'YYYY' },
      { id: 'endYear', label: 'Completion year', type: 'number', placeholder: 'YYYY' },
      { id: 'gradeOrScore', label: 'Percentage / CGPA', type: 'text', placeholder: 'e.g. 8.2' },
    ],
  },
  {
    key: 'skills',
    title: 'Skill',
    empty: 'No skills listed yet.',
    hint: 'Add the skills you use at work.',
    dialogHint: 'A skill you use in your current role.',
    columns: [
      { label: 'Skill', key: 'skillName' },
      { label: 'Category', key: 'skillCategory' },
      { label: 'Level', key: 'proficiencyLevel' },
      { label: 'Experience (yrs)', key: 'yearsOfExperience' },
    ],
    fields: [
      { id: 'skillName', label: 'Skill name', type: 'text', required: true, placeholder: 'e.g. Excel' },
      { id: 'skillCategory', label: 'Skill category', type: 'text', placeholder: 'e.g. Technical' },
      {
        id: 'proficiencyLevel',
        label: 'Skill level',
        type: 'select',
        options: ['', 'Beginner', 'Intermediate', 'Advanced', 'Expert'],
      },
      { id: 'yearsOfExperience', label: 'Experience (years)', type: 'number', placeholder: 'e.g. 2' },
      { id: 'lastAssessedDate', label: 'Last assessed', type: 'date', placeholder: 'Select date' },
    ],
  },
  {
    key: 'training',
    title: 'Training',
    empty: 'No training or certification records yet.',
    hint: 'Add courses and certificates.',
    dialogHint: 'A course or certificate that belongs on your employee record.',
    columns: [
      { label: 'Course', key: 'certificationName' },
      { label: 'Provider', key: 'issuingBody' },
      { label: 'Completed', key: 'issueDate', kind: 'date' },
      { label: 'Expiry', key: 'expiryDate', kind: 'date' },
    ],
    fields: [
      { id: 'certificationName', label: 'Course name', type: 'text', required: true, placeholder: 'Course or certificate' },
      { id: 'issuingBody', label: 'Training provider', type: 'text', required: true, placeholder: 'Provider name' },
      { id: 'certificateNumber', label: 'Certificate number', type: 'text', placeholder: 'Certificate no.' },
      { id: 'issueDate', label: 'Completion date', type: 'date', required: true, placeholder: 'Select completion date' },
      { id: 'expiryDate', label: 'Expiry date', type: 'date', placeholder: 'Select expiry date' },
      { id: 'status', label: 'Status', type: 'select', options: ['', 'Active', 'Expired', 'Revoked'] },
      { id: 'documentUrl', label: 'Certificate URL', type: 'url', wide: true, placeholder: 'https://' },
    ],
  },
  {
    key: 'documents',
    title: 'Document',
    empty: 'No documents uploaded yet.',
    hint: 'Upload ID, address or other supporting files.',
    dialogHint: 'Upload a file, or paste a link if it is already online.',
    columns: [
      { label: 'Type', key: 'documentType' },
      { label: 'Name', key: 'documentName' },
      { label: 'Expiry', key: 'expiryDate', kind: 'date' },
      { label: 'File', key: 'fileUrl', kind: 'file' },
    ],
    fields: [
      {
        id: 'documentType',
        label: 'Document type',
        type: 'select',
        options: ['', 'ID Proof', 'Address Proof', 'Education', 'Experience', 'Other'],
        required: true,
      },
      { id: 'documentName', label: 'Document name', type: 'text', required: true, placeholder: 'e.g. Aadhaar card' },
      { id: 'file', label: 'Upload document', type: 'file', wide: true },
      { id: 'fileUrl', label: 'File URL', type: 'url', wide: true, placeholder: 'https://', hint: 'Optional if you already uploaded a file.' },
      { id: 'expiryDate', label: 'Expiry date', type: 'date', placeholder: 'Select expiry date' },
      { id: 'notes', label: 'Notes', type: 'textarea', wide: true, placeholder: 'Optional notes' },
    ],
  },
  {
    key: 'contacts',
    title: 'Emergency contact',
    empty: 'No emergency contacts yet.',
    hint: 'Add who we should call in an emergency.',
    dialogHint: 'Who we should call if something happens at work.',
    columns: [
      { label: 'Contact', key: 'contactName' },
      { label: 'Relationship', key: 'relationship' },
      { label: 'Phone', key: 'phone' },
      { label: 'Primary', key: 'isPrimary', kind: 'bool' },
    ],
    fields: [
      { id: 'contactName', label: 'Contact name', type: 'text', required: true, placeholder: 'Full name' },
      { id: 'relationship', label: 'Relationship', type: 'text', required: true, placeholder: 'e.g. Father' },
      { id: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '10-digit mobile' },
      { id: 'alternatePhone', label: 'Alternate phone', type: 'text', placeholder: 'Alternate number' },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'name@email.com' },
      { id: 'address', label: 'Address', type: 'textarea', wide: true, placeholder: 'Full address' },
      { id: 'isPrimary', label: 'Primary contact', type: 'checkbox', wide: true, hint: 'Call this person first.' },
    ],
  },
];

export const profileTabs: ProfileTab[] = [
  { id: 'personal', label: 'Personal', icon: UserRound },
  { id: 'professional', label: 'Work', icon: Briefcase },
  { id: 'identity', label: 'Identity', icon: IdCard },
  { id: 'dependents', label: 'Family', icon: Users, record: true },
  { id: 'references', label: 'References', icon: UserStar, record: true },
  { id: 'experience', label: 'Experience', icon: Briefcase, record: true },
  { id: 'education', label: 'Education', icon: GraduationCap, record: true },
  { id: 'skills', label: 'Skills', icon: Lightbulb, record: true },
  { id: 'training', label: 'Training', icon: Award, record: true },
  { id: 'bank', label: 'Bank & tax', icon: Banknote },
  { id: 'documents', label: 'Documents', icon: FileText, record: true },
  { id: 'contacts', label: 'Emergency', icon: Contact, record: true },
  { id: 'history', label: 'History', icon: History },
];

export const recordSectionByKey = Object.fromEntries(
  recordSections.map((section) => [section.key, section]),
) as Record<string, RecordSection>;

const COMPLETION_TAB: Record<string, string> = {
  personal: 'personal',
  contact: 'personal',
  professional: 'professional',
  identity: 'identity',
  bank: 'bank',
  dependents: 'dependents',
  references: 'references',
  documents: 'documents',
  education: 'education',
  experience: 'experience',
  skills: 'skills',
  training: 'training',
};

export function tabForCompletion(key: string) {
  return COMPLETION_TAB[key] ?? 'personal';
}

export function initialProfileTab() {
  if (typeof window === 'undefined') return 'personal';
  const hash = window.location.hash.replace('#', '');
  return profileTabs.some((tab) => tab.id === hash) ? hash : 'personal';
}

export function cleanRecordPayload(section: RecordSection, value: Record<string, unknown>) {
  const payload: Record<string, unknown> = { ...value };
  delete payload.id;
  delete payload.file;
  for (const field of section.fields) {
    const current = payload[field.id];
    if (
      current === '' &&
      (field.type === 'date' || field.type === 'number' || field.type === 'url' || field.type === 'email')
    ) {
      payload[field.id] = null;
    }
    if (field.type === 'number' && typeof current === 'string' && current.trim() !== '') {
      const parsed = Number(current);
      payload[field.id] = Number.isFinite(parsed) ? parsed : null;
    }
  }
  return payload;
}
