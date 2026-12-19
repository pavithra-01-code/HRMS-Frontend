import { Link } from 'react-router';

import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { SidebarSectionLabel } from '@/components/navigation/AppSidebar';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import { useEmployeeStats } from '../hooks/useEmployeeStats';

/** Sidebar section: each department with its headcount, linking to the filtered directory. */
export default function SidebarDepartments() {
  const stats = useEmployeeStats();
  const format = useFormatters();
  const departments = stats.data?.byDepartment ?? [];
  if (departments.length === 0) return null;

  return (
    <SidebarGroup className="px-2 py-1.5 group-data-[collapsible=icon]:hidden">
      <SidebarSectionLabel>Departments</SidebarSectionLabel>
      <SidebarMenu className="gap-0.5">
        {departments.map(({ departmentId, department, count }) => (
          <SidebarMenuItem key={departmentId}>
            <SidebarMenuButton asChild className="h-9 gap-3 px-3 text-muted-foreground">
              <Link to={`${EMPLOYEE_ROUTES.list}?${new URLSearchParams({ departmentId })}`}>
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    TONE_STYLES[toneFor(departmentId)].solid,
                  )}
                  aria-hidden
                />
                <span>{department}</span>
              </Link>
            </SidebarMenuButton>
            <SidebarMenuBadge className="top-2 text-xs font-normal text-muted-foreground">
              {format.number(count)}
            </SidebarMenuBadge>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
