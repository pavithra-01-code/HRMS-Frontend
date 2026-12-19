import {
  Boxes,
  Bot,
  Building2,
  Car,
  ClipboardList,
  GraduationCap,
  HardHat,
  HeartPulse,
  Landmark,
  Laptop,
  Plane,
  Receipt,
  ShieldCheck,
  Timer,
  Trophy,
  UserCheck,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { Option } from '@/types/common/common.types';

export const ADD_ON_TABS = ['MARKETPLACE', 'CUSTOM'] as const;
export type AddOnTab = (typeof ADD_ON_TABS)[number];

export const ADD_ON_CATEGORIES = [
  'FINANCE',
  'OPERATIONS',
  'TIME',
  'ENGAGEMENT',
  'TALENT',
  'COMPLIANCE',
] as const;
export type AddOnCategory = (typeof ADD_ON_CATEGORIES)[number];

export const ADD_ON_CATEGORY_META: Record<AddOnCategory, { label: string; tone: AccentTone }> = {
  FINANCE: { label: 'Finance', tone: 'success' },
  OPERATIONS: { label: 'Operations', tone: 'info' },
  TIME: { label: 'Time & projects', tone: 'primary' },
  ENGAGEMENT: { label: 'Engagement', tone: 'violet' },
  TALENT: { label: 'Talent', tone: 'warning' },
  COMPLIANCE: { label: 'Compliance & risk', tone: 'danger' },
};

export const ADD_ON_CATEGORY_OPTIONS: Option[] = ADD_ON_CATEGORIES.map((category) => ({
  value: category,
  label: ADD_ON_CATEGORY_META[category].label,
}));

export const PUBLISHER_TYPES = ['AETRAM', 'PARTNER'] as const;
export type PublisherType = (typeof PUBLISHER_TYPES)[number];

export const PUBLISHER_META: Record<PublisherType, { label: string; tone: StatusTone }> = {
  AETRAM: { label: 'By Aetram', tone: 'primary' },
  PARTNER: { label: 'Partner', tone: 'neutral' },
};

export const ADD_ON_VIEWS = ['ALL', 'INSTALLED', 'AVAILABLE'] as const;
export type AddOnView = (typeof ADD_ON_VIEWS)[number];

export const ADD_ON_VIEW_LABELS: Record<AddOnView, string> = {
  ALL: 'All',
  INSTALLED: 'Installed',
  AVAILABLE: 'Available',
};

export const MODULE_ICONS = [
  'receipt',
  'laptop',
  'user-check',
  'timer',
  'landmark',
  'heart-pulse',
  'trophy',
  'plane',
  'shield-check',
  'bot',
  'boxes',
  'clipboard-list',
  'graduation-cap',
  'car',
  'building',
  'utensils',
  'hard-hat',
] as const;
export type ModuleIcon = (typeof MODULE_ICONS)[number];

export const MODULE_ICON_META: Record<ModuleIcon, { label: string; icon: LucideIcon }> = {
  receipt: { label: 'Receipt', icon: Receipt },
  laptop: { label: 'Laptop', icon: Laptop },
  'user-check': { label: 'Visitor badge', icon: UserCheck },
  timer: { label: 'Timer', icon: Timer },
  landmark: { label: 'Bank', icon: Landmark },
  'heart-pulse': { label: 'Wellness', icon: HeartPulse },
  trophy: { label: 'Trophy', icon: Trophy },
  plane: { label: 'Travel', icon: Plane },
  'shield-check': { label: 'Shield', icon: ShieldCheck },
  bot: { label: 'Assistant', icon: Bot },
  boxes: { label: 'Inventory', icon: Boxes },
  'clipboard-list': { label: 'Checklist', icon: ClipboardList },
  'graduation-cap': { label: 'Learning', icon: GraduationCap },
  car: { label: 'Transport', icon: Car },
  building: { label: 'Facilities', icon: Building2 },
  utensils: { label: 'Cafeteria', icon: Utensils },
  'hard-hat': { label: 'Safety', icon: HardHat },
};

export const MODULE_ICON_OPTIONS: Option[] = MODULE_ICONS.map((icon) => ({
  value: icon,
  label: MODULE_ICON_META[icon].label,
}));

export const CUSTOM_MODULE_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export type CustomModuleStatus = (typeof CUSTOM_MODULE_STATUSES)[number];

export const CUSTOM_MODULE_STATUS_META: Record<
  CustomModuleStatus,
  { label: string; tone: StatusTone }
> = {
  DRAFT: { label: 'Draft', tone: 'warning' },
  PUBLISHED: { label: 'Published', tone: 'success' },
};

export const CUSTOM_MODULE_STATUS_OPTIONS: Option[] = CUSTOM_MODULE_STATUSES.map((status) => ({
  value: status,
  label: CUSTOM_MODULE_STATUS_META[status].label,
}));

export const CUSTOM_FIELD_ENTITIES = [
  'EMPLOYEE',
  'CANDIDATE',
  'LEAVE_REQUEST',
  'EXPENSE_CLAIM',
  'ASSET',
  'EXIT_REQUEST',
] as const;
export type CustomFieldEntity = (typeof CUSTOM_FIELD_ENTITIES)[number];

export const CUSTOM_FIELD_ENTITY_LABELS: Record<CustomFieldEntity, string> = {
  EMPLOYEE: 'Employee profile',
  CANDIDATE: 'Candidate',
  LEAVE_REQUEST: 'Leave request',
  EXPENSE_CLAIM: 'Expense claim',
  ASSET: 'Asset',
  EXIT_REQUEST: 'Exit request',
};

/** Lowercase words joined by single hyphens, starting with a letter: "visitor-log". */
export const MODULE_KEY_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export const CUSTOM_MODULE_LIMITS = {
  nameMax: 60,
  keyMin: 3,
  keyMax: 40,
  descriptionMax: 280,
} as const;
