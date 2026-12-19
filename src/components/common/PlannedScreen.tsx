import { Construction } from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

interface PlannedScreenProps {
  /** Design code from docs/product/screen-map.md, e.g. "HR-7". */
  code: string;
  title: string;
}

/** Stand-in for a designed screen whose module is not built yet. */
export function PlannedScreen({ code, title }: PlannedScreenProps) {
  usePageTitle(title);
  return (
    <div className="space-y-5">
      <PageHeader title={title} description={`Screen ${code}`} />
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState
          icon={Construction}
          title="Coming soon"
          description="This screen is designed and scheduled to be built."
        />
      </div>
    </div>
  );
}
