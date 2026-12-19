import type { RoleNavigation } from '@/components/navigation/navigation.types';

/**
 * Header utility icons (location, app launcher, appearance) were removed from the top bar.
 * Appearance and settings remain available from the Profile Dock / Workplace Settings.
 * Kept as a stable shell slot so MainLayout does not need a wider refactor.
 */
export function HrAdminHeader(_props: { navigation: RoleNavigation }) {
  return null;
}
