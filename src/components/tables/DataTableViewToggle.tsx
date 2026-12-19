import { ViewSwitch } from '@/components/common/ViewSwitch';
import { useUiStore } from '@/stores/ui/ui.store';

import { TABLE_VIEW_OPTIONS } from './table.constants';

/** Switches every data table between rows and cards; the choice is remembered. */
export function DataTableViewToggle() {
  const view = useUiStore((state) => state.tableView);
  const setView = useUiStore((state) => state.setTableView);
  return <ViewSwitch options={TABLE_VIEW_OPTIONS} value={view} onChange={setView} />;
}
