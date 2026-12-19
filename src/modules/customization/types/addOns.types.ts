import type { ID } from '@/types/common/common.types';

import type {
  AddOnCategory,
  CustomFieldEntity,
  CustomModuleStatus,
  ModuleIcon,
  PublisherType,
} from '../constants/addOns.constants';

export interface AddOn {
  id: ID;
  name: string;
  description: string;
  category: AddOnCategory;
  publisher: PublisherType;
  publisherName: string;
  icon: ModuleIcon;
  /** ₹ per active employee per month. */
  pricePerEmployee: number;
  /** Out of 5. */
  rating: number;
  reviewCount: number;
  highlights: string[];
  installed: boolean;
  /** Installed add-ons can be switched off without losing their data. */
  enabled: boolean;
  installedAt?: string;
  installedBy?: string;
}

export interface CustomModule {
  id: ID;
  name: string;
  key: string;
  icon: ModuleIcon;
  description: string;
  version: string;
  status: CustomModuleStatus;
  owner: string;
  ownerAvatarUrl?: string;
  records: number;
  updatedAt: string;
}

export interface CustomFieldSummary {
  entity: CustomFieldEntity;
  fieldCount: number;
  requiredCount: number;
  updatedAt: string;
}

export interface AddOnsOverview {
  addOns: AddOn[];
  customModules: CustomModule[];
  customFields: CustomFieldSummary[];
  /** Active employees add-ons are billed for. */
  billableEmployees: number;
}

export interface ToggleAddOnPayload {
  enabled: boolean;
}

export interface NewCustomModulePayload {
  name: string;
  key: string;
  icon: ModuleIcon;
  description: string;
}

export interface CustomModuleStatusPayload {
  status: CustomModuleStatus;
}
