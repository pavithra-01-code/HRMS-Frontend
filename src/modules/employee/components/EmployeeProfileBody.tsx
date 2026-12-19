import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { EmployeeProfileSectionId } from '../constants/employeeProfile.constants';
import type { Employee } from '../types/employee.types';
import { buildEmployeeProfileDisplay } from '../utils/buildEmployeeProfileDisplay';
import { ProfileSectionNav } from './profile/ProfileSectionNav';
import { ProfileSectionPanel } from './profile/ProfileSectionPanel';
import { ProfileSummaryCard } from './profile/ProfileSummaryCard';

export interface EmployeeProfileBodyProps {
  employee: Employee | null;
  fallbackName: string;
  fallbackEmail?: string;
  fallbackAvatar?: string;
  /** Fill empty fields with demo copy (self-service). Directory views still use real core fields. */
  demoFill?: boolean;
  sectionAction?: (sectionId: EmployeeProfileSectionId) => ReactNode;
}

/** Shared E-12 profile layout: summary, section nav, and field panels. */
export function EmployeeProfileBody({
  employee,
  fallbackName,
  fallbackEmail,
  fallbackAvatar,
  demoFill = false,
  sectionAction,
}: EmployeeProfileBodyProps) {
  const format = useFormatters();
  const [activeSection, setActiveSection] = useState<EmployeeProfileSectionId>('personal');

  const profile = useMemo(
    () =>
      buildEmployeeProfileDisplay({
        employee,
        fallbackName,
        fallbackEmail,
        fallbackAvatar,
        formatDate: format.date,
        demoFill,
      }),
    [employee, fallbackName, fallbackEmail, fallbackAvatar, format, demoFill],
  );

  return (
    <div className="space-y-4">
      <ProfileSummaryCard profile={profile} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] xl:items-start">
        <Card className="h-fit xl:sticky xl:top-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Sections</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ProfileSectionNav
              items={profile.nav}
              activeId={activeSection}
              onSelect={setActiveSection}
            />
          </CardContent>
        </Card>
        <ProfileSectionPanel
          profile={profile}
          sectionId={activeSection}
          action={sectionAction?.(activeSection)}
        />
      </div>
    </div>
  );
}
