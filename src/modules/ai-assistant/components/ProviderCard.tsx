import { ArrowRight, Bot, LockKeyhole } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { KEY_STATUS_META } from '../constants/aiPolicies.constants';
import type { AiProviderStatus } from '../types/aiPolicies.types';

const FLOW = ['HRMS app', 'HRMS backend', 'Claude API'];

/** Read-only connection status. Keys are managed in the backend vault and never shown here. */
export function ProviderCard({ provider }: { provider: AiProviderStatus }) {
  const format = useFormatters();
  const key = KEY_STATUS_META[provider.keyStatus];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="size-4 text-primary" aria-hidden />
          Model provider
        </CardTitle>
        <CardDescription className="text-[13px]">{provider.provider}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3">
          <LockKeyhole className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          <div className="min-w-0 space-y-1">
            <StatusBadge tone={key.tone} label={`API key: ${key.label}`} />
            <p className="text-xs text-muted-foreground">
              Stored and rotated in the backend secrets vault. It is never sent to browsers and
              cannot be viewed or changed here.
            </p>
          </div>
        </div>
        <DetailList
          className="sm:grid-cols-1"
          items={[
            { label: 'Model', value: provider.model },
            { label: 'Processing region', value: provider.region },
            { label: 'Key last rotated', value: format.date(provider.keyRotatedOn) },
          ]}
        />
        <ol className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Request flow">
          {FLOW.map((step, index) => (
            <li key={step} className="flex items-center gap-1.5">
              <span className="rounded-md bg-muted px-2 py-1 font-medium">{step}</span>
              {index < FLOW.length - 1 && (
                <ArrowRight className="size-3 text-muted-foreground" aria-hidden />
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
