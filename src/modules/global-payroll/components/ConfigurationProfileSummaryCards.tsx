import { CheckCircle2, ClipboardCheck, FileEdit, Layers3 } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollConfigurationProfileSummary } from '@/services/hrms/globalPayroll';

interface ConfigurationProfileSummaryCardsProps {
  data?: GlobalPayrollConfigurationProfileSummary;
  loading?: boolean;
}

export function ConfigurationProfileSummaryCards({
  data,
  loading,
}: ConfigurationProfileSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
      <MetricCard
        label="Total Profiles"
        value={value(data?.totalProfiles)}
        tone="primary"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Draft"
        value={value(data?.draftProfiles)}
        tone="warning"
        icon={FileEdit}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Validated"
        value={value(data?.validatedProfiles)}
        tone="primary"
        icon={ClipboardCheck}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Published"
        value={value(data?.publishedProfiles)}
        tone="success"
        icon={CheckCircle2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Avg Readiness"
        value={loading ? '…' : `${data?.averageReadinessPercentage ?? 0}%`}
        tone="primary"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}
