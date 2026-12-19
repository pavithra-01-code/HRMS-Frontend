import { NavLink, Outlet } from 'react-router';
import {
  BarChart3,
  Briefcase,
  FileStack,
  GitBranch,
  LayoutDashboard,
  UserRound,
  Users,
  CalendarClock,
} from 'lucide-react';

import { cn } from '@/utils/cn';

export const ATS_BASE = '/recruitment/ats';

export const ATS_LINKS = [
  { to: ATS_BASE, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: `${ATS_BASE}/jobs`, label: 'Job Requisitions', icon: Briefcase },
  { to: `${ATS_BASE}/applicants`, label: 'Applicant Manager', icon: Users },
  { to: `${ATS_BASE}/pipeline`, label: 'Hiring Pipeline', icon: GitBranch },
  { to: `${ATS_BASE}/interviews`, label: 'Interview Management', icon: CalendarClock },
  { to: `${ATS_BASE}/documents`, label: 'Document Collection', icon: FileStack },
  { to: `${ATS_BASE}/offers`, label: 'Offer Management', icon: UserRound },
  { to: `${ATS_BASE}/reports`, label: 'ATS Reports', icon: BarChart3 },
] as const;

export function AtsShell() {
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="text-sm text-muted-foreground">Recruitment / ATS</div>
      <div className="flex gap-2 overflow-x-auto border-b pb-2">
        {ATS_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={'end' in link ? link.end : false}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm whitespace-nowrap',
                isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
              )
            }
          >
            <link.icon className="size-4" />
            {link.label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
}

export function toneFor(status: string) {
  const value = status.toLowerCase();
  if (['open', 'active', 'approved', 'verified', 'accepted', 'hired', 'completed'].includes(value)) return 'success' as const;
  if (['released'].includes(value)) return 'info' as const;
  if (['pending', 'approval pending', 'in approval', 'scheduled', 'draft'].includes(value)) return 'warning' as const;
  if (['rejected', 'declined', 'overdue', 'correction', 'closed', 'withdrawn'].includes(value)) return 'danger' as const;
  return 'neutral' as const;
}
