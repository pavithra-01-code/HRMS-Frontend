import clientOverride from '@client-override';

import { applyBranding } from '@/client/branding/applyBranding';
import { resolveClientConfig } from '@/client/resolveClientConfig';
import { env } from '@/config/environment';
import { parseFeatureOverrides, resolveFeatureFlags } from '@/config/featureFlags';
import { getAvailableModules, MODULE_KEYS, NAV_ITEM_KEYS } from '@/config/moduleRegistry';
import { ROLE_SCREEN_KEYS } from '@/roles/roleRegistry';
import { apiClient } from '@/services/api/apiClient';
import { setupInterceptors } from '@/services/api/apiInterceptor';
import { sessionService } from '@/services/auth/session.service';
import { tenantService } from '@/services/tenant/tenant.service';
import { useClientStore } from '@/stores/client/client.store';

import { createQueryClient } from './providers/queryClient';
import { createAppRouter, loadModuleRoutes } from './router/routeConfig';

/**
 * Everything that must happen before the first render, in order:
 * mock API (dev) → HTTP interceptors → client config → flags → branding → session → routes.
 */
export async function bootstrap() {
  if (import.meta.env.VITE_API_MOCKING === 'true') {
    const { installMockApi } = await import('@/mocks/installMockApi');
    installMockApi(apiClient);
  }

  if (import.meta.env.VITE_API_MOCKING === 'true') {
    const { employeeForDemoName } = await import('@/mocks/data/employees');
    const { setEmployeePreviewNameResolver } = await import(
      '@/modules/employee/utils/demoNameResolver'
    );
    setEmployeePreviewNameResolver(employeeForDemoName);
  }

  setupInterceptors(apiClient, {
    refreshSession: sessionService.refreshAccessToken,
    onSessionExpired: sessionService.end,
  });

  const runtime = env.VITE_RUNTIME_CONFIG ? await tenantService.getConfig() : undefined;
  const config = resolveClientConfig({
    override: clientOverride.config,
    runtime,
    knownModuleKeys: MODULE_KEYS,
    knownNavItemKeys: [...NAV_ITEM_KEYS, ...ROLE_SCREEN_KEYS],
  });
  const flags = resolveFeatureFlags(
    config.featureFlags,
    env.isProduction ? undefined : parseFeatureOverrides(env.VITE_FEATURE_OVERRIDES),
  );

  useClientStore.getState().setClient({ config, flags, extensions: clientOverride.extensions });
  applyBranding(config.branding, document);

  const [moduleRoutes] = await Promise.all([
    loadModuleRoutes(getAvailableModules({ clientConfig: config, flags })),
    sessionService.restore(),
  ]);

  return { router: createAppRouter(moduleRoutes), queryClient: createQueryClient() };
}
