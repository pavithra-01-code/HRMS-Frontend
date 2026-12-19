import { CheckCircle2, FileEdit, FileStack, Layers3 } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollTemplateSummary } from '@/services/hrms/globalPayroll';

interface ConfigurationTemplateSummaryCardsProps {
  data?: GlobalPayrollTemplateSummary;
  loading?: boolean;
}

export function ConfigurationTemplateSummaryCards({
  data,
  loading,
}: ConfigurationTemplateSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total Templates"
        value={value(data?.totalTemplates)}
        tone="primary"
        icon={FileStack}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Active Templates"
        value={value(data?.activeTemplates)}
        tone="success"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Draft Templates"
        value={value(data?.draftTemplates)}
        tone="warning"
        icon={FileEdit}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Published Versions"
        value={value(data?.publishedVersions)}
        tone="primary"
        icon={CheckCircle2}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}