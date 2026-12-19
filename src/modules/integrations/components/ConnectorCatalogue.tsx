import { Plug } from 'lucide-react';
import { useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  CONNECTOR_CATEGORY_META,
  CONNECTOR_CATEGORY_OPTIONS,
  STATUS_TAB_LABELS,
  STATUS_TABS,
  type StatusTab,
} from '../constants/integrations.constants';
import type { Connector } from '../types/integrations.types';
import { filterConnectors, groupByCategory, tabCounts } from '../utils/integrationStats';

import { ConnectorCard } from './ConnectorCard';

interface ConnectorCatalogueProps {
  connectors: readonly Connector[];
  canManage: boolean;
  onOpen: (connector: Connector) => void;
}

export function ConnectorCatalogue({ connectors, canManage, onOpen }: ConnectorCatalogueProps) {
  const [tab, setTab] = useState<StatusTab>('ALL');
  const [category, setCategory] = useState<string>();
  const [search, setSearch] = useState('');
  const counts = tabCounts(connectors);
  const groups = groupByCategory(filterConnectors(connectors, { tab, category, search }));

  return (
    <Card>
      <CardHeader className="grid-cols-1 space-y-4">
        <div className="space-y-1">
          <CardTitle className="text-base">Connectors</CardTitle>
          <CardDescription className="text-[13px]">
            Pre-built integrations with the tools, banks and government portals you already use
          </CardDescription>
        </div>
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as StatusTab)}
            className="max-w-full min-w-0"
          >
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              {STATUS_TABS.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {STATUS_TAB_LABELS[item]}
                  <span className="text-muted-foreground tabular-nums">{counts[item]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput onSearch={setSearch} placeholder="Search connectors" />
            <FilterSelect
              label="Categories"
              value={category}
              options={CONNECTOR_CATEGORY_OPTIONS}
              onChange={setCategory}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {groups.length === 0 ? (
          <EmptyState
            icon={Plug}
            title="No connectors match"
            description="Try another status tab, category or search."
          />
        ) : (
          groups.map((group) => {
            const meta = CONNECTOR_CATEGORY_META[group.category];
            return (
              <section key={group.category} className="space-y-3">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h3 className="text-[13px] font-semibold">{meta.label}</h3>
                  <p className="text-xs text-muted-foreground">{meta.description}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.connectors.map((connector) => (
                    <ConnectorCard
                      key={connector.id}
                      connector={connector}
                      canManage={canManage}
                      onOpen={onOpen}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
