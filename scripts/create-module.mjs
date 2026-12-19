#!/usr/bin/env node
/**
 * Scaffolds a feature module that compiles and runs out of the box:
 *   npm run create:module -- grievance
 *   npm run create:module -- exit-interview
 *
 * Creates src/modules/<name>/ (constants, types, service, queries, hook, list page, routes,
 * manifest, public index), adds a permission group to the catalog and registers the manifest.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];

if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  console.error(
    'Usage: npm run create:module -- <kebab-case-name>   e.g. grievance, exit-interview',
  );
  process.exit(1);
}

const words = name.split('-');
const pascal = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const camel = pascal[0].toLowerCase() + pascal.slice(1);
const upper = words.join('_').toUpperCase();
const title = words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

const moduleDir = join(root, 'src', 'modules', name);
const permissionsFile = join(root, 'src', 'permissions', 'permissions.ts');
const registryFile = join(root, 'src', 'config', 'moduleRegistry.ts');

if (existsSync(moduleDir)) {
  console.error(`src/modules/${name} already exists.`);
  process.exit(1);
}

const files = {
  [`constants/${name}.constants.ts`]: `import type { ID } from '@/types/common/common.types';

export const ${upper}_ENDPOINTS = {
  list: '/${name}',
  detail: (id: ID) => \`/${name}/\${id}\`,
} as const;

export const ${upper}_ROUTES = {
  list: '/${name}',
} as const;

export const ${upper}_TABLE_KEY = '${name}.list';
`,

  [`types/${name}.types.ts`]: `import type { ListParams } from '@/types/api/api.types';
import type { ID } from '@/types/common/common.types';

export interface ${pascal} {
  id: ID;
  name: string;
}

export type ${pascal}ListParams = ListParams;
`,

  [`services/${name}.service.ts`]: `import { apiClient } from '@/services/api/apiClient';
import type { Paginated } from '@/types/api/api.types';

import { ${upper}_ENDPOINTS } from '../constants/${name}.constants';
import type { ${pascal}, ${pascal}ListParams } from '../types/${name}.types';

export const ${camel}Service = {
  list: (params: ${pascal}ListParams) =>
    apiClient.get<Paginated<${pascal}>>(${upper}_ENDPOINTS.list, { params }).then((r) => r.data),
};
`,

  [`queries/${name}.queries.ts`]: `import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { ${camel}Service } from '../services/${name}.service';
import type { ${pascal}ListParams } from '../types/${name}.types';

export const ${camel}Keys = {
  all: ['${name}'] as const,
  lists: () => [...${camel}Keys.all, 'list'] as const,
  list: (params: ${pascal}ListParams) => [...${camel}Keys.lists(), params] as const,
};

export const ${camel}Queries = {
  list: (params: ${pascal}ListParams) =>
    queryOptions({
      queryKey: ${camel}Keys.list(params),
      queryFn: () => ${camel}Service.list(params),
      placeholderData: keepPreviousData,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
`,

  [`hooks/use${pascal}List.ts`]: `import { useQuery } from '@tanstack/react-query';

import { ${camel}Queries } from '../queries/${name}.queries';
import type { ${pascal}ListParams } from '../types/${name}.types';

export function use${pascal}List(params: ${pascal}ListParams) {
  return useQuery(${camel}Queries.list(params));
}
`,

  [`pages/${pascal}ListPage.tsx`]: `import { createColumnHelper } from '@tanstack/react-table';

import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useDataTable } from '@/components/tables/useDataTable';
import { useListParams } from '@/hooks/api/useListParams';
import { useModuleLabel } from '@/hooks/modules/useModuleLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { ${upper}_TABLE_KEY } from '../constants/${name}.constants';
import { use${pascal}List } from '../hooks/use${pascal}List';
import type { ${pascal} } from '../types/${name}.types';

const column = createColumnHelper<${pascal}>();
const columns = [column.accessor('name', { header: 'Name', meta: { label: 'Name' } })];

export default function ${pascal}ListPage() {
  const title = useModuleLabel('${name}', '${title}');
  usePageTitle(title);

  const list = useListParams();
  const query = use${pascal}List(list.params);
  const tableState = useDataTable(${upper}_TABLE_KEY, list, query.data?.totalPages ?? 1);

  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={query.data?.items ?? []}
          totalRows={query.data?.total ?? 0}
          serverState={tableState}
          isLoading={query.isPending}
          isFetching={query.isPlaceholderData}
          getRowId={(row) => row.id}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={<SearchInput defaultValue={list.params.search} onSearch={list.setSearch} />}
            />
          )}
        />
      )}
    </div>
  );
}
`,

  [`routes/${name}.routes.ts`]: `import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: '${name}',
    handle: { permission: PERMISSIONS.${upper}.VIEW, breadcrumb: '${title}' } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/${pascal}ListPage')),
  },
];

export default routes;
`,

  [`${name}.module.ts`]: `import { Boxes } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ${upper}_ROUTES } from './constants/${name}.constants';

export const ${camel}Module = defineModule({
  key: '${name}',
  name: '${title}',
  basePath: ${upper}_ROUTES.list,
  icon: Boxes,
  enabledByDefault: false,
  permissions: Object.values(PERMISSIONS.${upper}),
  accessPermissions: [PERMISSIONS.${upper}.VIEW],
  navigation: [
    {
      key: '${name}.list',
      label: '${title}',
      path: ${upper}_ROUTES.list,
      permission: PERMISSIONS.${upper}.VIEW,
    },
  ],
  routes: () => import('./routes/${name}.routes'),
});
`,

  ['index.ts']: `/** Public API of the ${name} module. Export only what other modules need. */
export { ${camel}Keys } from './queries/${name}.queries';
export type { ${pascal} } from './types/${name}.types';
`,
};

function insertBefore(file, marker, text) {
  const source = readFileSync(file, 'utf8');
  const index = source.indexOf(marker);
  if (index < 0) throw new Error(`Could not find "${marker.trim()}" in ${file}`);
  writeFileSync(file, source.slice(0, index) + text + source.slice(index));
}

for (const [relative, contents] of Object.entries(files)) {
  const target = join(moduleDir, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

insertBefore(permissionsFile, '} as const;', `  ${upper}: {\n    VIEW: '${name}.view',\n  },\n`);

insertBefore(
  registryFile,
  'import { hasAnyPermission',
  `import { ${camel}Module } from '@/modules/${name}/${name}.module';\n`,
);
insertBefore(registryFile, '] as const satisfies', `  ${camel}Module,\n`);

console.warn(`Created src/modules/${name} and registered it.

Next steps:
  1. Add actions to PERMISSIONS.${upper} (src/permissions/permissions.ts) and role defaults.
  2. Model ${pascal} in types/, then extend the service, queries and pages.
  3. Enable it for a client: modules: { '${name}': { enabled: true } } (it is off by default).
  4. Place '${name}.list' in the role sidebars: navigation.layouts in client config.
  5. npm run lint && npm run typecheck && npm run test:run`);
