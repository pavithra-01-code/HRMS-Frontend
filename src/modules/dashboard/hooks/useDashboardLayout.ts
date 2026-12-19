import { useMemo } from 'react';

import type { ExtensionContribution } from '@/config/module.types';
import { useExtensions } from '@/hooks/modules/useExtensions';
import { pickForRoles } from '@/roles/roleRegistry';
import { useClientConfig } from '@/stores/client/client.store';
import { usePermissionStore } from '@/stores/permission/permission.store';

import { DEFAULT_COL_SPAN, type DashboardArea } from '../constants/dashboard.constants';

export interface PlacedWidget {
  extension: ExtensionContribution<'dashboard.widget'>;
  area: DashboardArea;
  colSpan: number;
  fill: boolean;
}

/**
 * Widgets for the current user: the client's layout for their primary role (or "default"),
 * else every permitted widget in contribution order. Widgets the user may not see are dropped.
 */
export function useDashboardLayout(): PlacedWidget[] {
  const widgets = useExtensions('dashboard.widget');
  const { layouts } = useClientConfig().dashboard;
  const roles = usePermissionStore((state) => state.roles);

  return useMemo(() => {
    const layout = pickForRoles(layouts, roles);
    if (!layout) {
      return widgets.map((extension) => ({
        extension,
        area: 'main' as const,
        colSpan: DEFAULT_COL_SPAN,
        fill: false,
      }));
    }

    const byKey = new Map(widgets.map((extension) => [extension.key, extension]));
    return layout.flatMap(({ widget, area = 'main', colSpan = DEFAULT_COL_SPAN, fill = false }) => {
      const extension = byKey.get(widget);
      return extension ? [{ extension, area, colSpan, fill }] : [];
    });
  }, [widgets, layouts, roles]);
}
