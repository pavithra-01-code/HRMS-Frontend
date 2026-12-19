import { useState } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useEssPolicy } from '@/modules/ess/hooks/useEssExit';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { PolicySection } from '@/services/hrms/workspace';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function PoliciesAndAnnouncementsScreen() {
  const handbook = useEssPolicy();
  const [active, setActive] = useState<PolicySection | null>(null);
  const policies = handbook.data?.policies ?? [];

  return (
    <MemberScreen
      title="Policy"
      description={
        handbook.data?.templateName
          ? `${handbook.data.templateName}${handbook.data.organizationName ? ` · ${handbook.data.organizationName}` : ''}`
          : 'Company handbook from HRMS.'
      }
    >
      {handbook.isLoading ? <LoadingState variant="rows" /> : null}
      {handbook.isError ? <PageNotice tone="danger">{getErrorMessage(handbook.error)}</PageNotice> : null}

      <SectionCard title="Policies" description={`${policies.length} section(s)`}>
        {policies.length === 0 && !handbook.isLoading ? (
          <EmptyState title="No policies published" description="HR has not published a handbook yet." />
        ) : (
          <ul className="divide-y rounded-lg border">
            {policies.map((policy) => (
              <li
                key={policy.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{policy.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {policy.category || 'Policy'} · v{policy.policyVersion}
                    {policy.effectiveDate ? ` · ${policy.effectiveDate}` : ''}
                    {policy.isMandatory ? ' · Mandatory' : ''}
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => setActive(policy)}>
                  View
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <Dialog open={Boolean(active)} onOpenChange={(next) => !next && setActive(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{active?.title}</DialogTitle>
            <DialogDescription>
              Version {active?.policyVersion}
              {active?.effectiveDate ? ` · Effective ${active.effectiveDate}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: active?.contentHtml || '' }}
          />
        </DialogContent>
      </Dialog>
    </MemberScreen>
  );
}

export default memberOnly(PoliciesAndAnnouncementsScreen, 'E-18', 'Policies & Announcements');
