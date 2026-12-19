import { CalendarCheck, ClipboardList, ListChecks, UserRound, type LucideIcon } from 'lucide-react';

import type { NavigationLayout } from '@/types/client/client.types';

import type { RoleScreen } from '../../role.types';

function screen(
  key: string,
  title: string,
  path: string,
  icon: LucideIcon,
  load: RoleScreen['load'],
): RoleScreen {
  return { key: `hr.${key}`, code: 'HR-X', title, path, icon, load };
}

export const HR_EXTRA_SCREENS = {
  checklist: screen('checklist', 'HR checklist', '/ops/checklists', ClipboardList, () =>
    import('./Checklists').then((module) => ({ default: module.HrChecklistPage })),
  ),
  checklistPolicy: screen(
    'checklist-policy',
    'Checklist policy',
    '/ops/checklist-policies',
    ListChecks,
    () => import('./Checklists').then((module) => ({ default: module.ChecklistPolicyPage })),
  ),
  profile: screen(
    'profile',
    'My profile',
    '/ops/profile',
    UserRound,
    () => import('../profile/ProfilePage'),
  ),
  myAttendance: screen(
    'my-attendance',
    'My attendance',
    '/me/attendance',
    CalendarCheck,
    () =>
      import('@/roles/member/time/AttendanceCalendar').then((module) => ({
        default: module.AttendanceCalendarScreen,
      })),
  ),
};

/**
 * Checklist policies are a tab on the HR checklist; My profile opens from the account card
 * at the foot of the sidebar. Both keep their routes.
 */
export const HR_EXTRA_SECTIONS: NavigationLayout['sections'] = [
  {
    key: 'hr-work',
    label: 'HR desk',
    items: [HR_EXTRA_SCREENS.checklist.key],
  },
  {
    key: 'my-space',
    label: 'My Space',
    items: [HR_EXTRA_SCREENS.myAttendance.key],
  },
];
