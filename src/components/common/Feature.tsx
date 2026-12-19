import type { ReactNode } from 'react';

import type { FeatureFlagKey } from '@/config/featureFlags';
import { useFeatureFlag } from '@/hooks/auth/useFeatureFlag';

interface FeatureProps {
  flag: FeatureFlagKey;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Feature({ flag, children, fallback = null }: FeatureProps) {
  const enabled = useFeatureFlag(flag);
  return <>{enabled ? children : fallback}</>;
}
