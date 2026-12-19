import { useCallback, useMemo } from 'react';

import { subtabOn } from '@/roles/companyModuleSubtabs';

import { useCompanyModuleStates } from './useModuleAccess';

/**
 * Sub-tab switches from Access Control → Modules for one screen.
 * `isOn(pageKey)` is false when that tab, or a tab above it, is switched off.
 * @param screenId the screen's switch id, e.g. `ems.settings`.
 */
export function useSubtabSwitches(screenId: string) {
  const { data } = useCompanyModuleStates();
  const off = useMemo(
    () => new Set((data ?? []).filter((state) => !state.isEnabled).map((state) => state.key)),
    [data],
  );
  const isOn = useCallback(
    (pageKey: string) => subtabOn(screenId, pageKey, (id) => !off.has(id)),
    [screenId, off],
  );
  return { isOn };
}
