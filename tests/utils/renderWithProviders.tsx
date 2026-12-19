import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { resolveClientConfig } from '@/client/resolveClientConfig';
import { resolveFeatureFlags } from '@/config/featureFlags';
import { MODULE_KEYS, NAV_ITEM_KEYS } from '@/config/moduleRegistry';
import type { RoleId } from '@/constants/role.constants';
import { ROLE_SCREEN_KEYS } from '@/roles/roleRegistry';
import { useClientStore } from '@/stores/client/client.store';
import { usePermissionStore } from '@/stores/permission/permission.store';
import type { ClientOverride } from '@/types/client/client.types';

export interface RenderOptions {
  /** Permissions granted to the test user. */
  permissions?: readonly string[];
  /** Roles of the test user; they pick the navigation and dashboard layouts. */
  roles?: readonly RoleId[];
  /** Client override applied on top of the product defaults. */
  client?: ClientOverride['config'];
  route?: string;
  queryClient?: QueryClient;
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
}

/** Renders inside a data router, React Query and the client/permission stores. */
export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const {
    permissions = [],
    roles = [],
    client = {},
    route = '/',
    queryClient = createTestQueryClient(),
  } = options;

  const config = resolveClientConfig({
    override: client,
    knownModuleKeys: MODULE_KEYS,
    knownNavItemKeys: [...NAV_ITEM_KEYS, ...ROLE_SCREEN_KEYS],
  });
  useClientStore.getState().setClient({
    config,
    flags: resolveFeatureFlags(config.featureFlags),
    extensions: [],
  });
  usePermissionStore.getState().setPermissions(permissions, roles);

  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [route] });

  return {
    user: userEvent.setup(),
    queryClient,
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}
