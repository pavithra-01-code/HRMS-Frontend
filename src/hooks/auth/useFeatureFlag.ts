import type { FeatureFlagKey } from '@/config/featureFlags';
import { useClientStore } from '@/stores/client/client.store';

export function useFeatureFlag(flag: FeatureFlagKey): boolean {
  return useClientStore((state) => state.flags[flag]);
}
