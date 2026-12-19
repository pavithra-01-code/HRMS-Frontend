import { CheckCircle2, Component, FileEdit, PauseCircle } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollComponentSummary } from '@/services/hrms/globalPayroll';

interface ComponentSummaryCardsProps {
  data?: GlobalPayrollComponentSummary;
  loading?: boolean;
}

export function ComponentSummaryCards({ data, loading }: ComponentSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total Components"
        value={value(data?.totalComponents)}
        tone="primary"
        icon={Component}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Active"
        value={value(data?.activeComponents)}
        tone="success"
        icon={CheckCircle2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Draft"
        value={value(data?.draftComponents)}
        tone="warning"
        icon={FileEdit}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Inactive"
        value={value(data?.inactiveComponents)}
        tone="neutral"
        icon={PauseCircle}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}
