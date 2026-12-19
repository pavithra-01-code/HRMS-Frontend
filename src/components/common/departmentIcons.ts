import {
  Building2,
  Code,
  FlaskConical,
  Handshake,
  Headset,
  Landmark,
  Megaphone,
  Package,
  Palette,
  Scale,
  ShieldCheck,
  Target,
  Truck,
  UserSearch,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** Icons a department can be given; the backend stores the key. */
export const DEPARTMENT_ICON_KEYS = [
  'building',
  'code',
  'quality',
  'product',
  'design',
  'research',
  'deals',
  'support',
  'campaigns',
  'finance',
  'people',
  'hiring',
  'strategy',
  'legal',
  'logistics',
  'facilities',
] as const;
export type DepartmentIcon = (typeof DEPARTMENT_ICON_KEYS)[number];

export const DEPARTMENT_ICONS: Record<DepartmentIcon, { label: string; icon: LucideIcon }> = {
  building: { label: 'Building', icon: Building2 },
  code: { label: 'Code', icon: Code },
  quality: { label: 'Quality', icon: ShieldCheck },
  product: { label: 'Product', icon: Package },
  design: { label: 'Design', icon: Palette },
  research: { label: 'Research', icon: FlaskConical },
  deals: { label: 'Deals', icon: Handshake },
  support: { label: 'Support', icon: Headset },
  campaigns: { label: 'Campaigns', icon: Megaphone },
  finance: { label: 'Finance', icon: Landmark },
  people: { label: 'People', icon: Users },
  hiring: { label: 'Hiring', icon: UserSearch },
  strategy: { label: 'Strategy', icon: Target },
  legal: { label: 'Legal', icon: Scale },
  logistics: { label: 'Logistics', icon: Truck },
  facilities: { label: 'Facilities', icon: Wrench },
};

export const DEFAULT_DEPARTMENT_ICON: DepartmentIcon = 'building';
