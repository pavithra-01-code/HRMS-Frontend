import type { LucideIcon } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { AccentTone } from '@/components/common/tones';

interface TeamLeadStatProps {
  label: string;
  value: string;
  footnote?: string;
  icon: LucideIcon;
  tone?: AccentTone;
}

/** Figure tile — shared MetricCard template. */
export function TeamLeadStat({ label, value, footnote, icon, tone = 'primary' }: TeamLeadStatProps) {
  return <MetricCard label={label} value={value} note={footnote} tone={tone} icon={icon} />;
}
