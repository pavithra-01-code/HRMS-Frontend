import { Award, Building, CalendarRange, Layers, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { SummaryStrip, UnsavedTabDialogs, useGuardedTabs } from '@/modules/settings';
import { PERMISSIONS } from '@/permissions/permissions';

import { CompanyProfileForm } from '../components/CompanyProfileForm';
import { DepartmentDialog } from '../components/DepartmentDialog';
import { DepartmentsTable } from '../components/DepartmentsTable';
import { GradeDialog } from '../components/GradeDialog';
import { GradesTable } from '../components/GradesTable';
import { ORGANIZATION_ROUTES } from '../constants/organization.constants';
import {
  INDUSTRY_LABELS,
  ORG_SETTINGS_TAB_LABELS,
  ORG_SETTINGS_TABS,
} from '../constants/orgSettings.constants';
import { useOrgSettings, useToggleDepartmentArchive } from '../hooks/useOrgSettings';
import type { GradeBand, OrgDepartment } from '../types/orgSettings.types';
import { fiscalYearRange } from '../utils/orgSettings';

/** Settings 12.1–12.3: company profile, departments, and designations with grade bands. */
export default function OrganizationSettingsPage() {
  const title = useNavItemLabel(ORGANIZATION_ROUTES.settings, 'Organization');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.ORGANIZATION.MANAGE);
  const settings = useOrgSettings();
  const toggleArchive = useToggleDepartmentArchive();
  const guard = useGuardedTabs(ORG_SETTINGS_TABS, 'PROFILE');
  const [departmentDialog, setDepartmentDialog] = useState<{
    department: OrgDepartment | null;
  } | null>(null);
  const [archiving, setArchiving] = useState<OrgDepartment | null>(null);
  const [gradeDialog, setGradeDialog] = useState<{ grade: GradeBand | null } | null>(null);

  const data = settings.data;
  const departments = data?.departments ?? [];
  const grades = data?.grades ?? [];
  const active = departments.filter((department) => department.status === 'ACTIVE');
  const subDepartments = active.filter((department) => department.parentId).length;
  const withoutHead = active.filter((department) => !department.head).length;
  const levels = [...grades].sort((a, b) => a.level - b.level);
  const designations = grades.reduce((total, grade) => total + grade.designations.length, 0);
  const fiscal = data ? fiscalYearRange(data.profile.fiscalYearStartMonth, new Date()) : undefined;
  const nextGradeCode = `G${Math.max(0, ...grades.map((grade) => grade.level)) + 1}`;

  const onEditDepartment = useCallback(
    (department: OrgDepartment) => setDepartmentDialog({ department }),
    [],
  );
  const onEditGrade = useCallback((grade: GradeBand) => setGradeDialog({ grade }), []);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Company profile, department structure, and the designations and grade bands used for offers and increments."
        actions={
          canManage &&
          (guard.tab === 'DEPARTMENTS' ? (
            <Button onClick={() => setDepartmentDialog({ department: null })}>
              <Plus aria-hidden />
              Add department
            </Button>
          ) : guard.tab === 'GRADES' ? (
            <Button onClick={() => setGradeDialog({ grade: null })}>
              <Plus aria-hidden />
              Add grade band
            </Button>
          ) : null)
        }
      />

      {data && (
        <SummaryStrip
          items={[
            {
              label: 'Company',
              value: data.profile.displayName,
              hint: INDUSTRY_LABELS[data.profile.industry],
              icon: Building,
            },
            {
              label: 'Fiscal year',
              value: fiscal?.label ?? '—',
              hint: fiscal && `${format.date(fiscal.start)} – ${format.date(fiscal.end)}`,
              icon: CalendarRange,
              tone: 'info',
            },
            {
              label: 'Active departments',
              value: String(active.length),
              hint: `${subDepartments} sub-departments · ${withoutHead} without a head`,
              icon: Layers,
              tone: withoutHead ? 'warning' : 'success',
            },
            {
              label: 'Grade bands',
              value: levels.length
                ? `${levels[0]?.code} – ${levels[levels.length - 1]?.code}`
                : '—',
              hint: `${designations} designations mapped`,
              icon: Award,
              tone: 'violet',
            },
          ]}
        />
      )}

      <QueryState query={settings} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <Tabs value={guard.tab} onValueChange={guard.requestTab}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              {ORG_SETTINGS_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab} className="px-3 py-1.5">
                  {ORG_SETTINGS_TAB_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="PROFILE" className="mt-4">
              <CompanyProfileForm
                profile={loaded.profile}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
            <TabsContent value="DEPARTMENTS" className="mt-4">
              <DepartmentsTable
                departments={loaded.departments}
                onEdit={onEditDepartment}
                onToggleArchive={setArchiving}
              />
            </TabsContent>
            <TabsContent value="GRADES" className="mt-4">
              <GradesTable grades={loaded.grades} onEdit={onEditGrade} />
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <DepartmentDialog
        open={departmentDialog !== null}
        onOpenChange={(open) => !open && setDepartmentDialog(null)}
        department={departmentDialog?.department ?? null}
        departments={departments}
        people={data?.people ?? []}
      />
      <GradeDialog
        open={gradeDialog !== null}
        onOpenChange={(open) => !open && setGradeDialog(null)}
        grade={gradeDialog?.grade ?? null}
        nextCode={nextGradeCode}
      />
      <ConfirmDialog
        open={archiving !== null}
        onOpenChange={(open) => !open && setArchiving(null)}
        title={
          archiving?.status === 'ACTIVE'
            ? `Archive ${archiving.name}?`
            : `Restore ${archiving?.name ?? 'department'}?`
        }
        description={
          archiving?.status === 'ACTIVE'
            ? archiving.headcount > 0
              ? `${archiving.headcount} people are still in this department. Move them first, then archive it.`
              : 'It disappears from pickers and reports going forward. History is kept and you can restore it.'
            : 'It becomes available again in pickers, approvals and reports.'
        }
        confirmLabel={archiving?.status === 'ACTIVE' ? 'Archive' : 'Restore'}
        destructive={archiving?.status === 'ACTIVE'}
        onConfirm={() => archiving && toggleArchive.mutateAsync(archiving)}
      />
      <UnsavedTabDialogs guard={guard} />
    </PageTransition>
  );
}
