import { createColumnHelper } from '@tanstack/react-table';
import {
  Briefcase,
  Clock3,
  FileSignature,
  FileText,
  Grid2x2,
  KeyRound,
  LifeBuoy,
  ListChecks,
  Pause,
  Play,
  Plug,
  RefreshCw,
  ScrollText,
  Send,
  Settings2,
  Shield,
  Unplug,
  Users,
  Video,
  Wallet,
  Webhook,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { SuperAdminScreen } from '../components/SuperAdminScreen';

interface Connector {
  name: string;
  group: string;
  detail: string;
  status: 'Healthy' | 'Retrying' | 'Available';
  connected: boolean;
}

interface Hook {
  name: string;
  target: string;
  active: boolean;
}

const STATUS_TONE: Record<Connector['status'], StatusTone> = {
  Healthy: 'success',
  Retrying: 'warning',
  Available: 'neutral',
};

const GROUP_ICONS: Record<string, LucideIcon> = {
  Attendance: Clock3,
  Chat: Send,
  Payroll: Wallet,
  Finance: FileText,
  Identity: Shield,
  Recruitment: Briefcase,
  HRMS: Users,
  Productivity: ListChecks,
  Documents: FileSignature,
  Meetings: Video,
  Helpdesk: LifeBuoy,
};

const INITIAL: Connector[] = [];

const WEBHOOKS: Hook[] = [];

const toOptions = (values: Iterable<string>): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

function ConnectorName({ connector }: { connector: Connector }) {
  const Icon = GROUP_ICONS[connector.group] ?? Grid2x2;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="truncate font-medium">{connector.name}</span>
    </span>
  );
}

/** Search, filters and the grid/table switch shared by the three tabs. */
function useListFilters() {
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [first, setFirst] = useState<string>();
  const [second, setSecond] = useState<string>();
  return {
    needle: query.trim().toLowerCase(),
    first,
    second,
    setFirst,
    setSecond,
    search: (placeholder: string) => (
      <SearchInput key={searchKey} onSearch={setQuery} placeholder={placeholder} />
    ),
    reset: () => {
      setFirst(undefined);
      setSecond(undefined);
      setQuery('');
      setSearchKey((key) => key + 1);
    },
    activeCount: Number(Boolean(first)) + Number(Boolean(second)),
  };
}

const connectorColumn = createColumnHelper<Connector>();
const hookColumn = createColumnHelper<Hook>();

function ConnectedTable({
  rows,
  onDisconnect,
}: {
  rows: Connector[];
  onDisconnect: (name: string) => void;
}) {
  const filters = useListFilters();
  const visible = rows.filter(
    (row) =>
      (!filters.first || row.group === filters.first) &&
      (!filters.second || row.status === filters.second) &&
      `${row.name} ${row.group} ${row.detail}`.toLowerCase().includes(filters.needle),
  );

  const columns = useMemo(
    () => [
      connectorColumn.accessor('name', {
        header: 'Integration',
        cell: ({ row }) => <ConnectorName connector={row.original} />,
      }),
      connectorColumn.accessor('group', { header: 'Category' }),
      connectorColumn.accessor('detail', {
        header: 'Details',
        meta: { cellClassName: 'text-muted-foreground', gridStacked: true },
      }),
      connectorColumn.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge label={getValue()} tone={STATUS_TONE[getValue()]} />,
      }),
      connectorColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => {
          const { name, status } = row.original;
          return (
            <DataTableRowActions
              label={name}
              actions={[
                {
                  label: 'Settings',
                  icon: Settings2,
                  onSelect: () => notify.info(`${name} settings`),
                },
                status === 'Retrying'
                  ? {
                      label: 'Retry now',
                      icon: RefreshCw,
                      onSelect: () => notify.success(`${name} retry queued`),
                    }
                  : {
                      label: 'Sync log',
                      icon: ScrollText,
                      onSelect: () => notify.success(`${name} sync log opened`),
                    },
                {
                  label: 'Disconnect',
                  icon: Unplug,
                  destructive: true,
                  onSelect: () => onDisconnect(name),
                },
              ]}
            />
          );
        },
      }),
    ],
    [onDisconnect],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.name}
      empty={
        <EmptyState
          title="No connected integrations match."
          description="Try another category, status, or search."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={filters.search('Search integrations')}
          filters={
            <FilterPanel activeCount={filters.activeCount} onReset={filters.reset}>
              <FilterSelect
                label="Categories"
                value={filters.first}
                options={toOptions(rows.map((row) => row.group))}
                onChange={filters.setFirst}
              />
              <FilterSelect
                label="Statuses"
                value={filters.second}
                options={toOptions(rows.map((row) => row.status))}
                onChange={filters.setSecond}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}

function AvailableTable({
  rows,
  onConnect,
}: {
  rows: Connector[];
  onConnect: (name: string) => void;
}) {
  const filters = useListFilters();
  const visible = rows.filter(
    (row) =>
      (!filters.first || row.group === filters.first) &&
      `${row.name} ${row.group}`.toLowerCase().includes(filters.needle),
  );

  const columns = useMemo(
    () => [
      connectorColumn.accessor('name', {
        header: 'Integration',
        cell: ({ row }) => <ConnectorName connector={row.original} />,
      }),
      connectorColumn.accessor('group', { header: 'Category' }),
      connectorColumn.accessor('status', {
        header: 'Status',
        cell: () => <StatusBadge label="Not connected" tone="neutral" />,
      }),
      connectorColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => (
          <Button
            type="button"
            size="sm"
            aria-label={`Connect ${row.original.name}`}
            onClick={() => onConnect(row.original.name)}
          >
            <Plug />
            Connect
          </Button>
        ),
      }),
    ],
    [onConnect],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.name}
      empty={
        <EmptyState
          title="No available integrations match."
          description="Try another category or search."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={filters.search('Search the catalogue')}
          filters={
            <FilterPanel activeCount={filters.activeCount} onReset={filters.reset}>
              <FilterSelect
                label="Categories"
                value={filters.first}
                options={toOptions(rows.map((row) => row.group))}
                onChange={filters.setFirst}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}

function WebhooksTable({ rows, onToggle }: { rows: Hook[]; onToggle: (name: string) => void }) {
  const filters = useListFilters();
  const visible = rows.filter(
    (row) =>
      (!filters.first || row.target === filters.first) &&
      (!filters.second || (row.active ? 'Active' : 'Paused') === filters.second) &&
      `${row.name} ${row.target}`.toLowerCase().includes(filters.needle),
  );

  const columns = useMemo(
    () => [
      hookColumn.accessor('name', {
        header: 'Event',
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet/12 text-violet">
              <Webhook className="size-4" aria-hidden />
            </span>
            <span className="truncate font-mono text-[13px] font-medium">{row.original.name}</span>
          </span>
        ),
      }),
      hookColumn.accessor('target', { header: 'Delivers to' }),
      hookColumn.accessor('active', {
        header: 'Status',
        cell: ({ getValue }) =>
          getValue() ? (
            <StatusBadge label="Active" tone="success" />
          ) : (
            <StatusBadge label="Paused" tone="neutral" />
          ),
      }),
      hookColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => {
          const { name, target, active } = row.original;
          return (
            <DataTableRowActions
              label={name}
              actions={[
                {
                  label: 'Send test',
                  icon: Send,
                  onSelect: () => notify.success(`Test ${name} sent to ${target}`),
                },
                {
                  label: active ? 'Pause' : 'Resume',
                  icon: active ? Pause : Play,
                  onSelect: () => onToggle(name),
                },
              ]}
            />
          );
        },
      }),
    ],
    [onToggle],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.name}
      empty={
        <EmptyState
          title="No webhooks match."
          description="Try another destination, status, or search."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={filters.search('Search webhooks')}
          filters={
            <FilterPanel activeCount={filters.activeCount} onReset={filters.reset}>
              <FilterSelect
                label="Destinations"
                value={filters.first}
                options={toOptions(rows.map((row) => row.target))}
                onChange={filters.setFirst}
              />
              <FilterSelect
                label="Statuses"
                value={filters.second}
                options={toOptions(['Active', 'Paused'])}
                onChange={filters.setSecond}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}

/** SA-4 Integrations hub. */
export default function IntegrationsHub() {
  const [connectors, setConnectors] = useState(INITIAL);
  const [hooks, setHooks] = useState(WEBHOOKS);
  const [tab, setTab] = useState('connected');
  const live = connectors.filter((item) => item.connected);
  const catalogue = connectors.filter((item) => !item.connected);

  const connect = useCallback((name: string) => {
    setConnectors((current) =>
      current.map((item) =>
        item.name === name
          ? { ...item, connected: true, status: 'Healthy', detail: 'Connected just now' }
          : item,
      ),
    );
    notify.success(`${name} connected`, 'It now appears under Connected.');
  }, []);

  const disconnect = useCallback((name: string) => {
    setConnectors((current) =>
      current.map((item) =>
        item.name === name
          ? { ...item, connected: false, status: 'Available', detail: 'Not connected' }
          : item,
      ),
    );
    notify.info(`${name} disconnected`, 'It is back in the catalogue.');
  }, []);

  const toggleHook = useCallback(
    (name: string) => {
      const hook = hooks.find((item) => item.name === name);
      if (!hook) return;
      setHooks((current) =>
        current.map((item) => (item.name === name ? { ...item, active: !item.active } : item)),
      );
      notify.info(`${name} ${hook.active ? 'paused' : 'resumed'}`);
    },
    [hooks],
  );

  return (
    <SuperAdminScreen
      title="Integrations"
      description="Connect devices, banks, chat tools and finance systems. Every sync is logged and can be retried."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              notify.info(
                'API keys',
                'Two live keys. Rotate them from this page when you are ready.',
              )
            }
          >
            <KeyRound />
            API keys
          </Button>
          <Button type="button" onClick={() => setTab('available')}>
            <Grid2x2 />
            Browse catalogue
          </Button>
        </>
      }
    >
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value="connected">Connected · {live.length}</TabsTrigger>
          <TabsTrigger value="available">Available · {catalogue.length}</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks · {hooks.length}</TabsTrigger>
        </TabsList>
        <TabsContent value="connected">
          <ConnectedTable rows={live} onDisconnect={disconnect} />
        </TabsContent>
        <TabsContent value="available">
          <AvailableTable rows={catalogue} onConnect={connect} />
        </TabsContent>
        <TabsContent value="webhooks">
          <WebhooksTable rows={hooks} onToggle={toggleHook} />
        </TabsContent>
      </Tabs>
    </SuperAdminScreen>
  );
}
