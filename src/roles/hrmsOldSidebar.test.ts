import { describe, expect, it } from 'vitest';

import { ROLES } from '@/constants/role.constants';

import {
  EMS_SECTION,
  FORBIDDEN_SIDEBAR_LABELS,
  HR_TEAM_SECTIONS,
  HR_ZONES,
  MEMBER_MY_SPACE,
  MEMBER_ZONES,
  OLD_SA_LEAF_LABELS,
  PEOPLE_SECTIONS,
  SETTINGS_SECTIONS,
  SIDEBAR_MIGRATION_RULES,
  TIME_MASTERS_SECTIONS,
} from './hrmsOldSidebar';
import { NAV_ITEMS } from './navItems';
import { ROLE_REGISTRY, ROLE_SCREEN_KEYS } from './roleRegistry';

type NavRef =
  | string
  | { key: string; label: string }
  | { key: string; label: string; children?: NavRef[] };

function labelsOf(refs: readonly NavRef[]): string[] {
  return refs.flatMap((ref) => {
    if (typeof ref === 'string') return [ref];
    return [ref.label, ...('children' in ref && ref.children ? labelsOf(ref.children) : [])];
  });
}

function sectionKeys(roleId: keyof typeof ROLE_REGISTRY) {
  return ROLE_REGISTRY[roleId].navigation.sections.map((section) => section.key);
}

function collectKeys(refs: readonly NavRef[]): string[] {
  return refs.flatMap((ref) => {
    if (typeof ref === 'string') return [ref];
    return [ref.key, ...('children' in ref && ref.children ? collectKeys(ref.children) : [])];
  });
}

describe('HRMS_OLD sidebar migration', () => {
  it('documents the six migration rules', () => {
    expect(SIDEBAR_MIGRATION_RULES).toHaveLength(6);
  });

  it('keeps Employee on My Space only', () => {
    expect(sectionKeys(ROLES.MEMBER)).toEqual(['my-space', 'ems']);
    expect(MEMBER_ZONES.map((zone) => zone.label)).toEqual(['My Space', 'EMS']);
    const mySpaceLabels = labelsOf(MEMBER_MY_SPACE.flatMap((section) => section.items));
    expect(mySpaceLabels).toEqual(
      expect.arrayContaining([
        'My Attendance',
        'My Leave',
        'My Payslips',
        'Open Opportunities',
        'My Applications',
        'My Referrals',
        'Available Loans',
        'Request Exit (Offboarding)',
        'Asset Handover',
        'Feedback Form',
      ]),
    );
    expect(mySpaceLabels).not.toContain('My Exit Documents');
    for (const hidden of ['My Profile', 'My Documents', 'My Assets']) {
      expect(mySpaceLabels).not.toContain(hidden);
    }
    for (const hidden of [
      'My Claims',
      'Investment Declaration',
      'Growth',
      'Policy',
      'My Induction',
      'My Exit',
      'Workplace',
      'My Tickets',
      'My Surveys',
    ]) {
      expect(mySpaceLabels).not.toContain(hidden);
    }
  });

  it('gives Manager My Space + Team + People and Team Lead My Space + Team', () => {
    expect(sectionKeys(ROLES.MANAGER)).toEqual(['my-space', 'team', 'people', 'ems']);
    expect(sectionKeys(ROLES.TEAM_LEAD)).toEqual(['my-space', 'team', 'ems']);
  });

  it('gives HR Admin and Super Admin My Space, Team, People and Settings (Time Masters under Settings)', () => {
    expect(HR_ZONES.map((zone) => zone.label)).toEqual([
      'My Space',
      'Team',
      'People',
      'Settings',
      'EMS',
    ]);
    for (const role of [ROLES.HR_ADMIN, ROLES.SUPER_ADMIN] as const) {
      expect(sectionKeys(role)).toEqual(['my-space', 'team', 'people', 'settings', 'ems']);
    }
  });

  it('uses old Team approval names', () => {
    expect(labelsOf(HR_TEAM_SECTIONS.flatMap((section) => section.items))).toEqual([
      'Team Attendance',
      'Leave Approvals',
      'Attendance Approvals',
      'Offboarding Approvals',
    ]);
  });

  it('keeps People and Settings group names from the old menu', () => {
    expect(PEOPLE_SECTIONS.map((section) => section.label)).toEqual([
      'Recruitment',
      'Onboard',
      'Workforce',
      'Time Operations',
      'Payroll',
      'Global Payroll',
      'Offboarding',
    ]);
    expect(SETTINGS_SECTIONS.map((section) => section.label)).toEqual([
      'Organization',
      'Access Control',
      'Time Masters',
      'System',
    ]);
  });

  it('Time Masters has Configuration and Setup with Attendance Policy', () => {
    expect(TIME_MASTERS_SECTIONS.map((section) => section.label)).toEqual(['Time Masters']);
    const module = TIME_MASTERS_SECTIONS[0];
    const configuration = module?.items?.find(
      (item) => typeof item !== 'string' && item.label === 'Configuration',
    );
    const setup = module?.items?.find(
      (item) => typeof item !== 'string' && item.label === 'Setup',
    );
    expect(
      configuration && typeof configuration !== 'string' && 'children' in configuration
        ? labelsOf(configuration.children ?? [])
        : [],
    ).toEqual([
      'Shifts',
      'Holidays',
      'Break Management',
      'Leave Policy',
      'Special Permission Leave',
      'SPL Leadership Dashboard',
      'Attendance Policy',
    ]);
    expect(
      setup && typeof setup !== 'string' && 'children' in setup
        ? labelsOf(setup.children ?? [])
        : [],
    ).toEqual([
      'Location',
      'Department',
      'Leave Policy Mapping',
      'Attendance Policy Mapping',
    ]);
    expect(labelsOf(TIME_MASTERS_SECTIONS.flatMap((section) => section.items ?? []))).toContain(
      'Break Management',
    );
    expect(labelsOf(TIME_MASTERS_SECTIONS.flatMap((section) => section.items ?? []))).not.toContain(
      'Attendance Submission',
    );
  });

  it('hides Talent, Induction, and trimmed Offboarding leaves for HR / Super Admin', () => {
    const peopleLabels = labelsOf(PEOPLE_SECTIONS.flatMap((section) => section.items));
    for (const hidden of [
      'Talent',
      'Induction',
      'Candidates',
      'Interviews',
      'Offers',
      'Candidate Documents',
      'Onboarding Checklist',
      'Offboarding Checklist',
      'Exit Interview',
      'Clearances',
      'Exceptions',
    ]) {
      expect(peopleLabels).not.toContain(hidden);
    }
    const recruitment = PEOPLE_SECTIONS.find((section) => section.label === 'Recruitment');
    expect(recruitment ? labelsOf(recruitment.items) : []).toEqual([
      'Pipeline',
      'Offer Letters',
      'ATS',
      'Dashboard',
      'Job Requisitions',
      'Applicant Manager',
      'Hiring Pipeline',
      'Interview Management',
      'Document Collection',
      'Offer Management',
      'ATS Reports',
      'Configuration',
    ]);
    const offboarding = PEOPLE_SECTIONS.find((section) => section.label === 'Offboarding');
    expect(offboarding ? labelsOf(offboarding.items) : []).toEqual([
      'Employee Offboarding',
      'Asset Handover',
      'Feedback Forms',
      'Exit Documents',
      'Final Settlement',
      'Approver Configuration',
    ]);
    expect(offboarding ? labelsOf(offboarding.items) : []).not.toContain('Dashboard');
    expect(offboarding ? labelsOf(offboarding.items) : []).not.toContain('Reports');
  });

  it('exposes every old Super Admin / HR Admin leaf label', () => {
    const text = JSON.stringify({ zones: HR_ZONES, settings: SETTINGS_SECTIONS });
    for (const label of OLD_SA_LEAF_LABELS) {
      expect(text).toContain(`"label":"${label}"`);
    }
  });

  it('does not advertise design-only modules as complete', () => {
    for (const role of Object.values(ROLE_REGISTRY)) {
      const text = JSON.stringify(role.navigation.sections);
      for (const banned of FORBIDDEN_SIDEBAR_LABELS) {
        expect(text.toLowerCase()).not.toContain(banned.toLowerCase());
      }
    }
  });

  it('keeps Time & Leave as one sidebar module with My Attendance and My Leave as tabs', () => {
    const time = MEMBER_ZONES[0]?.items.find(
      (item) => typeof item !== 'string' && item.label === 'Time & Leave',
    );
    expect(time && typeof time !== 'string' && 'children' in time ? labelsOf(time.children ?? []) : []).toEqual([
      'My Attendance',
      'My Leave',
    ]);
  });

  it('keeps EMS as one sidebar module with leaves as ModuleWorkspaceNav top tabs', () => {
    const ems = EMS_SECTION.items.find(
      (item) => typeof item !== 'string' && (item.key === 'nav.ems' || item.label === 'EMS'),
    );
    expect(ems && typeof ems !== 'string' && 'children' in ems ? labelsOf(ems.children ?? []) : []).toEqual([
      'EMS Dashboard',
      'Employee Activity',
      'Employee Access',
      'Device Management',
      'Screenshots',
      'Application & Website Usage',
      'Reports & Analytics',
      'Settings',
    ]);
  });

  it('maps every non-heading sidebar key to a registered screen or module nav item', () => {
    const known = new Set([...Object.values(NAV_ITEMS), ...ROLE_SCREEN_KEYS]);
    for (const role of Object.values(ROLE_REGISTRY)) {
      const keys = collectKeys([
        role.navigation.home.item,
        ...role.navigation.sections.flatMap((section) => section.items),
      ]);
      for (const key of keys) {
        if (key.startsWith('nav.')) continue;
        expect(known).toContain(key);
      }
    }
  });
});
