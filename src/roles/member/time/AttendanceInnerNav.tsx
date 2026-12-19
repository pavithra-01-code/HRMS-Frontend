import { NavLink } from 'react-router';

import { cn } from '@/utils/cn';

import { MEMBER_SCREENS as S } from '../member.screens';

const TABS = [
  { to: S.punchInOut.path, label: 'Punch In / Out' },
  { to: S.attendanceCalendar.path, label: 'Calendar' },
  { to: S.regularizeWfhOnDuty.path, label: 'Requests' },
] as const;

/** In-page tools for My Attendance. These are not sidebar items. */
export function AttendanceInnerNav() {
  return (
    <nav
      aria-label="My Attendance"
      className="flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
    >
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === S.attendanceCalendar.path}
          className={({ isActive }) =>
            cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
              isActive && 'bg-primary/12 font-semibold text-primary shadow-sm',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
