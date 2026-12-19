import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAuth } from '@/hooks/auth/useAuth';
import { moduleAccess, type ModuleAccess } from '@/roles/companyModules';
import { ROLE_SCREENS } from '@/roles/roleRegistry';
import { companyModuleKeys, companyModulesApi } from '@/services/hrms/companyModules';

import { useActiveModules } from './useActiveModules';

/** The company's module switches (Access Control → Modules), shared by every caller. */
export function useCompanyModuleStates() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: companyModuleKeys.all,
    queryFn: companyModulesApi.list,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    // If the switches cannot be read, show every module rather than hiding any.
    retry: 1,
  });
}

/** What the switched-off modules and screens hide from the menu and which URLs they block. */
export function useModuleAccess(): ModuleAccess {
  const modules = useActiveModules();
  const { data } = useCompanyModuleStates();

  return useMemo(() => {
    const paths = new Map<string, string>();
    for (const module of modules) {
      for (const item of module.navigation) if (item.path) paths.set(item.key, item.path);
    }
    for (const screen of ROLE_SCREENS) if (screen.path) paths.set(screen.key, screen.path);
    const disabled = (data ?? []).filter((state) => !state.isEnabled).map((state) => state.key);
    return moduleAccess(disabled, (key) => paths.get(key));
  }, [modules, data]);
}
