import type { ClientConfig, ClientOverride } from '@/types/client/client.types';
import { deepMerge } from '@/utils/object/deepMerge';

import { clientConfigSchema, type NavItemRef } from './clientConfig.schema';
import { defaultClientConfig } from './default/default.config';

export class ClientConfigError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid client configuration:\n- ${issues.join('\n- ')}`);
    this.name = 'ClientConfigError';
    this.issues = issues;
  }
}

function collectNavItemKeys(refs: NavItemRef[]): string[] {
  return refs.flatMap((ref) => {
    if (typeof ref === 'string') return [ref];
    if ('children' in ref && ref.children?.length) return collectNavItemKeys(ref.children);
    return [ref.key];
  });
}

export interface ResolveClientConfigInput {
  /** Build-time client override ("@client-override"). */
  override: ClientOverride['config'];
  /** Runtime tenant configuration from the backend, if enabled. */
  runtime?: unknown;
  /** Module keys from the module registry; unknown references are rejected. */
  knownModuleKeys: readonly string[];
  /** Nav item keys from the module registry; navigation layouts may only reference these. */
  knownNavItemKeys: readonly string[];
}

function findUnknownReferences(
  config: ClientConfig,
  knownModuleKeys: readonly string[],
  knownNavItemKeys: readonly string[],
): string[] {
  const modules = new Set(knownModuleKeys);
  const navItems = new Set(knownNavItemKeys);
  const issues = Object.keys(config.modules)
    .filter((key) => !modules.has(key))
    .map((key) => `modules.${key}: unknown module "${key}"`);

  for (const [role, layout] of Object.entries(config.navigation.layouts)) {
    const path = `navigation.layouts.${role}`;
    if (!navItems.has(layout.home.item)) {
      issues.push(`${path}.home: unknown nav item "${layout.home.item}"`);
    }
    for (const section of layout.sections) {
      for (const ref of section.items) {
        const keys =
          typeof ref !== 'string' && 'children' in ref && ref.children?.length
            ? collectNavItemKeys(ref.children)
            : [typeof ref === 'string' ? ref : ref.key];
        for (const key of keys) {
          if (!navItems.has(key)) issues.push(`${path}.${section.key}: unknown nav item "${key}"`);
        }
      }
    }
  }
  return issues;
}

/** Merges product defaults ← build override ← runtime config, then validates the result. */
export function resolveClientConfig({
  override,
  runtime,
  knownModuleKeys,
  knownNavItemKeys,
}: ResolveClientConfigInput): ClientConfig {
  const merged = deepMerge(defaultClientConfig, override, runtime);
  const result = clientConfigSchema.safeParse(merged);

  if (!result.success) {
    throw new ClientConfigError(
      result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`),
    );
  }

  const issues = findUnknownReferences(result.data, knownModuleKeys, knownNavItemKeys);
  if (issues.length > 0) throw new ClientConfigError(issues);

  return result.data;
}
