import type { ThemePresetKey } from '@/client/themes';
import type { ClientConfig } from '@/types/client/client.types';
import type { ID } from '@/types/common/common.types';

import type { CornerRadius } from '../constants/branding.constants';

export type LoginVariant = ClientConfig['loginScreen']['variant'];
export type SsoProvider = ClientConfig['loginScreen']['ssoProviders'][number];

/** An image the tenant uploaded (kept by the mock as a browser URL) or a bundled asset. */
export interface BrandAsset {
  url: string;
  fileName?: string;
}

/** The editable part of the client's `branding` and `loginScreen` configuration. */
export interface BrandingSettings {
  companyName: string;
  productName: string;
  logoLight: BrandAsset;
  logoMark: BrandAsset;
  favicon: BrandAsset;
  theme: ThemePresetKey;
  /** Hex, e.g. "#4F46E5"; becomes the `primary` theme tokens. */
  primaryColor: string;
  radius: CornerRadius;
  login: {
    variant: LoginVariant;
    tagline?: string;
    ssoProviders: SsoProvider[];
  };
}

export interface BrandingVersion {
  id: ID;
  version: number;
  summary: string;
  publishedBy: string;
  publishedByAvatarUrl?: string;
  publishedAt: string;
  settings: BrandingSettings;
}

export interface BrandingOverview {
  /** Newest first; the first entry is what is live. */
  history: BrandingVersion[];
  /** Product defaults from the base client configuration. */
  defaults: BrandingSettings;
}

export interface PublishBrandingPayload {
  settings: BrandingSettings;
}
