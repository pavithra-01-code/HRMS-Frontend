import { useMemo } from 'react';

import type { AnyExtension, ExtensionContribution, ExtensionPoint } from '@/config/module.types';
import { useClientStore } from '@/stores/client/client.store';

import { usePermission } from '../auth/usePermission';

import { useActiveModules } from './useActiveModules';

/**
 * Contributions for an extension point from active modules plus client extensions.
 * A client extension with mode "replace" substitutes the contribution with the same key
 * (or, if none matches, all module contributions for that point).
 */
export function useExtensions<P extends ExtensionPoint>(point: P): ExtensionContribution<P>[] {
  const modules = useActiveModules();
  const clientExtensions = useClientStore((state) => state.extensions);
  const flags = useClientStore((state) => state.flags);
  const { check } = usePermission();

  return useMemo(() => {
    let contributions: AnyExtension[] = modules
      .flatMap((module) => module.extensions ?? [])
      .filter((extension) => extension.point === point);

    for (const { mode, ...extension } of clientExtensions) {
      if (extension.point !== point) continue;
      if (mode === 'add') {
        contributions.push(extension);
        continue;
      }
      const index = contributions.findIndex((existing) => existing.key === extension.key);
      if (index >= 0) contributions[index] = extension;
      else contributions = [extension];
    }

    const visible = contributions
      .filter(
        (extension) =>
          check({ permission: extension.permission, anyOf: extension.anyOf }) &&
          (!extension.featureFlag || flags[extension.featureFlag]),
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    // Every entry was filtered by `point`, which the union type cannot narrow generically.
    return visible as unknown as ExtensionContribution<P>[];
  }, [modules, clientExtensions, flags, check, point]);
}
