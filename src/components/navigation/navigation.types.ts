import type { LucideIcon } from 'lucide-react';

export interface NavLinkItem {
  key: string;
  label: string;
  /** Omitted on expandable group headers. */
  path?: string;
  icon?: LucideIcon;
  children?: NavLinkItem[];
}

export interface NavGroup {
  key: string;
  label: string;
  items: NavLinkItem[];
}

/** The role home: the first screen after sign-in, e.g. "HR Dashboard" or "My Home". */
export interface NavHome extends NavLinkItem {
  description?: string;
}

export interface RoleNavigation {
  home?: NavHome;
  groups: NavGroup[];
}
