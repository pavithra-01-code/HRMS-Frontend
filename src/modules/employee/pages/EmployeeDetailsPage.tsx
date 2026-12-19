import { Download, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { ExtensionRenderer } from '@/components/common/ExtensionSlot';
import { DeleteDialog } from '@/components/dialogs/DeleteDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useExtensions } from '@/hooks/modules/useExtensions';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { downloadEmployeeProfile } from '@/modules/employee/utils/downloadEmployeeProfile';

import { EmployeeProfileBody } from '../components/EmployeeProfileBody';
import { EMPLOYEE_ROUTES } from '../constants/employee.constants';
import { useEmployee } from '../hooks/useEmployee';
import { useEmployeeIdParam } from '../hooks/useEmployeeIdParam';
import { useDeleteEmployee } from '../queries/employee.mutations';

const OVERVIEW_TAB = 'overview';

export default function EmployeeDetailsPage() {
  usePageTitle('Employee');
  const navigate = useNavigate();
  const { can } = usePermission();
  const employeeId = useEmployeeIdParam();
  const employee = useEmployee(employeeId);
  const profileTabs = useExtensions('employee.profile.tab');
  const deleteEmployee = useDeleteEmployee();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <PageTransition className="space-y-5">
      <QueryState query={employee} loading={<LoadingState variant="page" />}>
        {(data) => (
          <>
            <PageHeader
              title={data.fullName}
              description="View and manage employee profile information."
              actions={
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => downloadEmployeeProfile(data.fullName, data)}
                  >
                    <Download aria-hidden />
                    Download profile
                  </Button>
                  {can(PERMISSIONS.EMPLOYEE.EDIT) && (
                    <Button variant="outline" size="icon-sm" asChild title="Edit">
                      <Link to={EMPLOYEE_ROUTES.edit(data.id)} aria-label="Edit">
                        <Pencil aria-hidden />
                      </Link>
                    </Button>
                  )}
                  {can(PERMISSIONS.EMPLOYEE.DELETE) && (
                    <Button
                      variant="outline"
                      size="icon-sm"
                      title="Delete"
                      aria-label="Delete"
                      className="text-destructive"
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
              }
            />

            {profileTabs.length > 0 ? (
              <Tabs defaultValue={OVERVIEW_TAB}>
                <TabsList>
                  <TabsTrigger value={OVERVIEW_TAB}>Profile</TabsTrigger>
                  {profileTabs.map((tab) => (
                    <TabsTrigger key={tab.key} value={tab.key}>
                      {tab.title ?? tab.key}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value={OVERVIEW_TAB} className="pt-2">
                  <EmployeeProfileBody
                    employee={data}
                    fallbackName={data.fullName}
                    fallbackEmail={data.workEmail}
                    fallbackAvatar={data.avatarUrl}
                    demoFill={false}
                  />
                </TabsContent>
                {profileTabs.map((tab) => (
                  <TabsContent key={tab.key} value={tab.key} className="pt-2">
                    <ExtensionRenderer extension={tab} props={{ employeeId: data.id }} />
                  </TabsContent>
                ))}
              </Tabs>
            ) : (
              <EmployeeProfileBody
                employee={data}
                fallbackName={data.fullName}
                fallbackEmail={data.workEmail}
                fallbackAvatar={data.avatarUrl}
                demoFill={false}
              />
            )}

            <DeleteDialog
              open={confirmDelete}
              onOpenChange={setConfirmDelete}
              entityLabel="employee"
              entityName={data.fullName}
              onConfirm={async () => {
                await deleteEmployee.mutateAsync(data);
                navigate(EMPLOYEE_ROUTES.list, { replace: true });
              }}
            />
          </>
        )}
      </QueryState>
    </PageTransition>
  );
}
