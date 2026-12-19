import { create } from 'zustand';

import { defaultClientConfig } from '@/client/default/default.config';
import { FEATURE_FLAGS, type ResolvedFeatureFlags } from '@/config/featureFlags';
import type { ClientExtension } from '@/config/module.types';
import type { ClientConfig } from '@/types/client/client.types';

interface ClientState {
  config: ClientConfig;
  flags: ResolvedFeatureFlags;
  extensions: readonly ClientExtension[];
  setClient: (client: {
    config: ClientConfig;
    flags: ResolvedFeatureFlags;
    extensions: readonly ClientExtension[];
  }) => void;
}

/** Resolved client configuration. Starts with product defaults; bootstrap replaces it. */
export const useClientStore = create<ClientState>()((set) => ({
  config: defaultClientConfig,
  flags: { ...FEATURE_FLAGS },
  extensions: [],
  setClient: (client) => set(client),
}));

export const useClientConfig = () => useClientStore((state) => state.config);
