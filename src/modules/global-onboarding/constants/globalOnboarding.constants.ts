export const GLOBAL_ONBOARDING_ROUTES = {
  root: '/global-onboarding',
  configuration: '/global-onboarding/configuration',
  packs: '/global-onboarding/packs',
  assignments: '/global-onboarding/assignments',
  hrReview: '/global-onboarding/hr-review',
  tracker: '/global-onboarding/tracker',
  assignAssets: '/global-onboarding/assign-assets',
  create: '/global-onboarding/create',
} as const;

export const STAGE_OWNER_OPTIONS = [
  'HR Admin',
  'HR Ops',
  'HR Manager',
  'Talent Acquisition',
  'Candidate',
  'Compliance Team',
  'BGV Team',
  'IT Admin',
  'Admin Team',
  'Payroll Team',
  'Hiring Manager',
  'System',
] as const;

export const STAGE_ICON_OPTIONS = [
  { key: 'users', label: 'Users' },
  { key: 'file-text', label: 'Document' },
  { key: 'check-circle', label: 'Approval' },
  { key: 'user-plus', label: 'Registration' },
  { key: 'id-card', label: 'Identity' },
  { key: 'graduation-cap', label: 'Education' },
  { key: 'briefcase', label: 'Employment' },
  { key: 'gauge', label: 'Credit Check' },
  { key: 'shield-check', label: 'Compliance' },
  { key: 'scan-search', label: 'Verification' },
  { key: 'file-check', label: 'Certificate' },
  { key: 'scroll-text', label: 'Policies' },
  { key: 'video', label: 'Videos' },
  { key: 'clipboard-check', label: 'Quiz / Task' },
  { key: 'book-open', label: 'Induction' },
  { key: 'badge-check', label: 'Employee ID' },
  { key: 'laptop', label: 'IT / Assets' },
  { key: 'building', label: 'Administration' },
  { key: 'wallet', label: 'Payroll' },
  { key: 'heart-handshake', label: 'Protection' },
  { key: 'list-checks', label: 'Checklist' },
  { key: 'sliders', label: 'Custom' },
  { key: 'plug', label: 'Integration' },
  { key: 'file-spreadsheet', label: 'Form' },
  { key: 'layers', label: 'General' },
] as const;

export const STAGE_CONFIG_TABS = [
  { key: 'basic', label: 'Basic Configuration', ready: true },
  { key: 'instructions', label: 'Instructions', ready: true },
  { key: 'conditions', label: 'Conditions', ready: true },
  { key: 'documents', label: 'Documents', ready: false },
  { key: 'forms', label: 'Forms', ready: false },
  { key: 'validation', label: 'Validation Rules', ready: false },
  { key: 'dependencies', label: 'Dependencies', ready: false },
  { key: 'approvals', label: 'Approvals', ready: false },
  { key: 'completion', label: 'Completion Criteria', ready: false },
] as const;

export type StageConfigTabKey = (typeof STAGE_CONFIG_TABS)[number]['key'];
