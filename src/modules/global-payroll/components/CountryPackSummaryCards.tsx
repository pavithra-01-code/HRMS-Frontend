import { CheckCircle2, FileEdit, Globe2, Layers3 } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollCountryPackSummary } from '@/services/hrms/globalPayroll';

interface CountryPackSummaryCardsProps {
  data?: GlobalPayrollCountryPackSummary;
  loading?: boolean;
}

export function CountryPackSummaryCards({ data, loading }: CountryPackSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total Countries"
        value={value(data?.totalCountries)}
        tone="primary"
        icon={Globe2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Active Country Packs"
        value={value(data?.activeCountryPacks)}
        tone="success"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Draft Country Packs"
        value={value(data?.draftCountryPacks)}
        tone="primary"
        icon={FileEdit}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Published Versions"
        value={value(data?.publishedVersions)}
        tone="warning"
        icon={CheckCircle2}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}
