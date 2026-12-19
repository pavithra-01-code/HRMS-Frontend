import { MainLayout } from '@/layouts/MainLayout/MainLayout';
import { EmployeePreviewProvider } from '@/modules/employee/context/EmployeePreviewProvider';

/** Authenticated routes: app shell plus global employee preview. */
export function AuthenticatedShell() {
  return (
    <EmployeePreviewProvider>
      <MainLayout />
    </EmployeePreviewProvider>
  );
}
