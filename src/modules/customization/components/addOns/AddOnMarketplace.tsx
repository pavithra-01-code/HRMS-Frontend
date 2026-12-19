import { Puzzle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  ADD_ON_CATEGORY_OPTIONS,
  ADD_ON_VIEW_LABELS,
  ADD_ON_VIEWS,
  type AddOnView,
} from '../../constants/addOns.constants';
import type { AddOn } from '../../types/addOns.types';
import { byInstalledThenRating, inAddOnView } from '../../utils/addOns';

import { AddOnCard } from './AddOnCard';

interface AddOnMarketplaceProps {
  addOns: readonly AddOn[];
  canManage: boolean;
  togglingId: string | undefined;
  onInstall: (addOn: AddOn) => void;
  onUninstall: (addOn: AddOn) => void;
  onToggle: (addOn: AddOn) => void;
}

export function AddOnMarketplace({ addOns, togglingId, ...actions }: AddOnMarketplaceProps) {
  const [view, setView] = useState<AddOnView>('ALL');
  const [category, setCategory] = useState<string>();
  const [search, setSearch] = useState('');

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return addOns
      .filter(
        (addOn) =>
          inAddOnView(view, addOn) &&
          (!category || addOn.category === category) &&
          (!needle ||
            addOn.name.toLowerCase().includes(needle) ||
            addOn.publisherName.toLowerCase().includes(needle) ||
            addOn.description.toLowerCase().includes(needle)),
      )
      .sort(byInstalledThenRating);
  }, [addOns, view, category, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput onSearch={setSearch} placeholder="Search add-ons or publishers" />
          <FilterSelect
            label="Categories"
            value={category}
            options={ADD_ON_CATEGORY_OPTIONS}
            onChange={setCategory}
          />
        </div>
        <Tabs value={view} onValueChange={(value) => setView(value as AddOnView)}>
          <TabsList>
            {ADD_ON_VIEWS.map((item) => (
              <TabsTrigger key={item} value={item} className="gap-1.5 px-2.5">
                {ADD_ON_VIEW_LABELS[item]}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {addOns.filter((addOn) => inAddOnView(item, addOn)).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {visible.length ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visible.map((addOn) => (
            <AddOnCard
              key={addOn.id}
              addOn={addOn}
              toggling={togglingId === addOn.id}
              {...actions}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Puzzle}
          title="No add-ons match"
          description="Clear the search or pick another category."
        />
      )}
    </div>
  );
}
