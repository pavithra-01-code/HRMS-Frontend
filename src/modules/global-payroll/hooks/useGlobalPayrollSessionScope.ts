import { useMemo } from 'react';

import { useAuthStore } from '@/stores/auth/auth.store';

/**
 * Session country / legal-entity scope for Global Payroll.
 * System admins see all countries; everyone else is locked to JWT countryCode.
 */
export function useGlobalPayrollSessionScope() {
  const user = useAuthStore((state) => state.user);

  return useMemo(() => {
    const isSystemAdmin = user?.isSystemAdmin === true;
    const countryCode = user?.countryCode?.trim().toUpperCase() || null;
    const legalEntityId = user?.legalEntityId ?? null;
    const lockedCountryCode = isSystemAdmin ? null : countryCode;

    return {
      isSystemAdmin,
      countryCode,
      legalEntityId,
      /** Non-null when catalogs/filters must be forced to this country. */
      lockedCountryCode,
      canSwitchCountry: isSystemAdmin,
    };
  }, [user]);
}
