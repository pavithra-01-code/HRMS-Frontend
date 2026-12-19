import { SquareKanban } from 'lucide-react';

import { ViewSwitch, type ViewSwitchOption } from '@/components/common/ViewSwitch';
import { TABLE_VIEW_OPTIONS } from '@/components/tables/table.constants';
import { useUiStore, type TableView } from '@/stores/ui/ui.store';

type PipelineView = 'board' | TableView;

const PIPELINE_VIEW_OPTIONS: readonly ViewSwitchOption<PipelineView>[] = [
  { value: 'board', label: 'Board view', icon: SquareKanban },
  ...TABLE_VIEW_OPTIONS,
];

interface PipelineViewSwitchProps {
  board: boolean;
  onBoardChange: (board: boolean) => void;
}

/** Board, or the shared table/grid layouts every other list uses. */
export function PipelineViewSwitch({ board, onBoardChange }: PipelineViewSwitchProps) {
  const tableView = useUiStore((state) => state.tableView);
  const setTableView = useUiStore((state) => state.setTableView);

  return (
    <ViewSwitch
      options={PIPELINE_VIEW_OPTIONS}
      value={board ? 'board' : tableView}
      onChange={(view) => {
        if (view !== 'board') setTableView(view);
        onBoardChange(view === 'board');
      }}
    />
  );
}
