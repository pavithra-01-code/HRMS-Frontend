import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';

import type { Permission } from '@/permissions/permission.types';
import type { LoginSlide } from '@/types/client/client.types';
import type { ID } from '@/types/common/common.types';

import type { FeatureFlagKey } from './featureFlags';

/** `handle` of every module route; enforced by RouteAccessGate and read by Breadcrumbs. */
export interface AppRouteHandle {
  permission?: Permission;
  anyOf?: readonly Permission[];
  featureFlag?: FeatureFlagKey;
  breadcrumb?: string;
}

/**
 * A navigable screen a module offers. Role navigation layouts (client config) place items in
 * sidebar sections by `key`, so keys are a stable contract: "<module>.<screen>".
 */
export interface ModuleNavItem {
  key: string;
  label: string;
  path: string;
  /** Defaults to the module icon. */
  icon?: LucideIcon;
  permission?: Permission;
  anyOf?: readonly Permission[];
  featureFlag?: FeatureFlagKey;
}

/** Props each extension point passes to its contributions. */
export interface ExtensionPropsMap {
  'dashboard.widget': Record<string, never>;
  'employee.profile.tab': { employeeId: ID };
  'settings.section': Record<string, never>;
  'shell.header': Record<string, never>;
  /** Extra sidebar sections below the navigation, e.g. departments. */
  'shell.sidebar': Record<string, never>;
  /** Cards pinned above the user card at the bottom of the sidebar, e.g. a setup checklist. */
  'shell.sidebar.footer': Record<string, never>;
  'shell.floating': Record<string, never>;
  'auth.login.hero': { productName: string; tagline?: string; slides?: LoginSlide[] };
}

export type ExtensionPoint = keyof ExtensionPropsMap;

export interface ExtensionContribution<P extends ExtensionPoint = ExtensionPoint> {
  point: P;
  /** Globally unique, e.g. "employee.headcount". Clients replace contributions by key. */
  key: string;
  title?: string;
  order?: number;
  permission?: Permission;
  anyOf?: readonly Permission[];
  featureFlag?: FeatureFlagKey;
  load: () => Promise<{ default: ComponentType<ExtensionPropsMap[P]> }>;
}

export type AnyExtension = { [P in ExtensionPoint]: ExtensionContribution<P> }[ExtensionPoint];

/** Client-provided contribution: adds a new one or replaces an existing one with the same key. */
export type ClientExtension = AnyExtension & { mode: 'add' | 'replace' };

export interface ModuleManifest {
  /** Matches the module folder name. */
  key: string;
  name: string;
  description?: string;
  basePath: string;
  icon: LucideIcon;
  enabledByDefault: boolean;
  featureFlag?: FeatureFlagKey;
  /** Every permission this module defines. */
  permissions: readonly Permission[];
  /** ANY of these grants access to the module. */
  accessPermissions: readonly Permission[];
  /** Screens available for role navigation layouts; placement is decided by client config. */
  navigation: readonly ModuleNavItem[];
  /** Lazy so that page code never lands in the main bundle. */
  routes?: () => Promise<{ default: RouteObject[] }>;
  extensions?: readonly AnyExtension[];
}

export function defineModule<const TManifest extends ModuleManifest>(
  manifest: TManifest,
): TManifest {
  return manifest;
}

/** Route `lazy` for a page module with a default export, so each page is its own chunk. */
export function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await load()).default });
}
