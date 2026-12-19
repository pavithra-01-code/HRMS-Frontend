import { LayoutGrid, List } from 'lucide-react';

import type { ViewSwitchOption } from '@/components/common/ViewSwitch';
import type { TableView } from '@/stores/ui/ui.store';

/** Row-menu column; in grid view it sits in each card's corner. */
export const ACTIONS_COLUMN_ID = 'actions';

export const TABLE_VIEW_OPTIONS: readonly ViewSwitchOption<TableView>[] = [
  { value: 'grid', label: 'Grid view', icon: LayoutGrid },
  { value: 'table', label: 'Table view', icon: List },
];
