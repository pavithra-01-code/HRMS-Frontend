import type { z } from 'zod';

import type {
  clientConfigSchema,
  customFieldDefinitionSchema,
  dashboardPlacementSchema,
  fieldRuleSchema,
  loginSlideSchema,
  navigationLayoutSchema,
} from '@/client/clientConfig.schema';
import type { ClientExtension } from '@/config/module.types';
import type { DeepPartial } from '@/types/common/common.types';

export type ClientConfig = z.infer<typeof clientConfigSchema>;
export type BrandingConfig = ClientConfig['branding'];
export type LocaleConfig = ClientConfig['locale'];
export type WorkflowConfig = ClientConfig['workflows'];
export type FieldRule = z.infer<typeof fieldRuleSchema>;
export type EntityFieldRules = Record<string, FieldRule>;
export type CustomFieldDefinition = z.infer<typeof customFieldDefinitionSchema>;
export type NavigationLayout = z.infer<typeof navigationLayoutSchema>;
export type DashboardPlacement = z.infer<typeof dashboardPlacementSchema>;
export type LoginSlide = z.infer<typeof loginSlideSchema>;

/** Shape of src/client/overrides/<client-id>/index.ts (and client/default/noOverride.ts). */
export interface ClientOverride {
  config: DeepPartial<ClientConfig>;
  extensions: ClientExtension[];
}
