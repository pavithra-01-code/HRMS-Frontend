import { AreaChart } from '@/components/charts/AreaChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { AUDIT_SEVERITY_META } from '../constants/audit.constants';
import type { AuditSummary } from '../types/audit.types';

const SERIES = [
  { key: 'info', label: AUDIT_SEVERITY_META.INFO.label, color: AUDIT_SEVERITY_META.INFO.color },
  {
    key: 'notice',
    label: AUDIT_SEVERITY_META.NOTICE.label,
    color: AUDIT_SEVERITY_META.NOTICE.color,
  },
  {
    key: 'critical',
    label: AUDIT_SEVERITY_META.CRITICAL.label,
    color: AUDIT_SEVERITY_META.CRITICAL.color,
  },
];

export function AuditActivityCard({ summary }: { summary: AuditSummary }) {
  const format = useFormatters();
  const hourly = summary.granularity === 'HOUR';
  const data = summary.activity.map(({ label, info, notice, critical }) => ({
    label: hourly ? label : format.pattern(label, 'd MMM'),
    info,
    notice,
    critical,
  }));

  return (
    <ChartCard
      title="Activity"
      description={`Events per ${hourly ? 'hour today' : 'day'}, stacked by severity`}
    >
      <AreaChart data={data} xKey="label" series={SERIES} stacked height={260} />
    </ChartCard>
  );
}
