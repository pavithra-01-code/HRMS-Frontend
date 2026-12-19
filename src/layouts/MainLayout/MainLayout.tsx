import { Outlet } from 'react-router';

import { ExtensionSlot } from '@/components/common/ExtensionSlot';
import { AppSidebar } from '@/components/navigation/AppSidebar';
import { ModuleWorkspaceNav } from '@/components/navigation/ModuleWorkspaceNav';
import { CompanyCard } from '@/components/navigation/CompanyCard';
import { ModuleOffGuard } from '@/components/navigation/ModuleOffGuard';
import { GlobalSearch } from '@/components/navigation/GlobalSearch';
import { Topbar } from '@/components/navigation/Topbar';
import { NotificationsButton, PersonaliseButton, WorkspaceChip } from '@/components/navigation/TopbarActions';
import { ScrollToTop } from '@/components/navigation/ScrollToTop';
import { UserMenu } from '@/components/navigation/UserMenu';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { HrAdminHeader } from '@/roles/hr-admin/shell/HrAdminHeader';
import { useAuth } from '@/hooks/auth/useAuth';
import { EmsMenuSync } from '@/modules/ems/EmsMenuSync';
import { useLogout } from '@/hooks/auth/useLogout';
import { useNavigation } from '@/hooks/modules/useNavigation';
import { useFullscreenShortcut } from '@/hooks/ui/useFullscreen';
import { useUiStore } from '@/stores/ui/ui.store';

/** Authenticated application shell: sidebar navigation, top bar and the routed page. */
export function MainLayout() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const logout = useLogout();
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const onLogout = () => void logout();
  useFullscreenShortcut();

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <EmsMenuSync />
      <AppSidebar
        navigation={navigation}
        header={<CompanyCard />}
        sections={<ExtensionSlot point="shell.sidebar" props={{}} />}
        footer={
          <div className="space-y-3 group-data-[collapsible=icon]:hidden">
            <ExtensionSlot point="shell.sidebar.footer" props={{}} />
          </div>
        }
      />
      <SidebarInset className="min-w-0">
        <Topbar
          search={<GlobalSearch navigation={navigation} />}
          actions={
            <>
              <ExtensionSlot point="shell.header" props={{}} />
              <HrAdminHeader navigation={navigation} />
              <NotificationsButton />
              <PersonaliseButton />
            </>
          }
          workspace={<WorkspaceChip />}
          account={user && <UserMenu user={user} onLogout={onLogout} />}
        />
        <main
          id="main-content"
          className="mx-auto min-h-0 w-full max-w-[1440px] flex-1 overflow-y-auto overscroll-contain p-3 md:p-4 lg:p-5"
        >
          <ModuleWorkspaceNav navigation={navigation} />
          <ModuleOffGuard>
            <Outlet />
          </ModuleOffGuard>
        </main>
      </SidebarInset>
      <ExtensionSlot point="shell.floating" props={{}} />
      <ScrollToTop />
    </SidebarProvider>
  );
}
