import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { customizationKeys, customizationQueries } from '../queries/customization.queries';
import { brandingService } from '../services/customization.service';
import type {
  BrandingSettings,
  BrandingVersion,
  PublishBrandingPayload,
} from '../types/branding.types';

export function useBrandingOverview() {
  return useQuery(customizationQueries.branding());
}

function useInvalidateBranding() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: customizationKeys.branding() });
}

export function usePublishBranding() {
  const invalidate = useInvalidateBranding();
  return useApiMutation<BrandingVersion, BrandingSettings>({
    mutationFn: (settings) =>
      brandingService.publish({ settings } satisfies PublishBrandingPayload),
    successMessage: (version) => `Branding v${version.version} is live for everyone`,
    errorTitle: 'Could not publish the branding',
    onSuccess: invalidate,
  });
}

export function useRestoreBranding() {
  const invalidate = useInvalidateBranding();
  return useApiMutation<BrandingVersion, BrandingVersion>({
    mutationFn: (version) => brandingService.restore(version.id),
    successMessage: (restored, source) => `Restored v${source.version} as v${restored.version}`,
    errorTitle: 'Could not restore that version',
    onSuccess: invalidate,
  });
}
