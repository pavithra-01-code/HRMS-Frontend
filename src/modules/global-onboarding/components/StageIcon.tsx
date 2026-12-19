import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Gauge,
  GraduationCap,
  HeartHandshake,
  IdCard,
  Laptop,
  Layers,
  ListChecks,
  Plug,
  ScanSearch,
  ScrollText,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  Video,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  users: Users,
  'file-text': FileText,
  'check-circle': CheckCircle2,
  'user-plus': UserPlus,
  'id-card': IdCard,
  'graduation-cap': GraduationCap,
  briefcase: Briefcase,
  gauge: Gauge,
  'shield-check': ShieldCheck,
  shield: Shield,
  'scan-search': ScanSearch,
  'file-check': FileCheck2,
  'book-open': BookOpen,
  'badge-check': BadgeCheck,
  laptop: Laptop,
  building: Building2,
  wallet: Wallet,
  'heart-handshake': HeartHandshake,
  'list-checks': ListChecks,
  sliders: SlidersHorizontal,
  plug: Plug,
  'clipboard-check': ClipboardCheck,
  'file-spreadsheet': FileSpreadsheet,
  'scroll-text': ScrollText,
  video: Video,
  layers: Layers,
};

export function StageIcon({
  iconKey,
  className = 'size-4',
}: {
  iconKey?: string | null;
  className?: string;
}) {
  const Icon = (iconKey && ICON_MAP[iconKey.toLowerCase()]) || Layers;
  return <Icon className={className} aria-hidden />;
}
