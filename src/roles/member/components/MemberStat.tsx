import type { LucideIcon } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { AccentTone } from '@/components/common/tones';

interface MemberStatProps {
  label: string;
  value: string;
  footnote?: string;
  icon: LucideIcon;
  tone?: AccentTone;
}

/** Compact KPI — shared MetricCard template. */
export function MemberStat({ label, value, footnote, icon, tone = 'primary' }: MemberStatProps) {
  return <MetricCard label={label} value={value} note={footnote} tone={tone} icon={icon} />;
}
