import { KeyRound, Plus, Trash2, Webhook } from 'lucide-react';
import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { formatTimeAgo } from '@/utils/date/formatDate';

import {
  API_KEY_ENVIRONMENT_META,
  API_QUOTA_WARNING_PERCENT,
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_STATUS_META,
} from '../constants/integrations.constants';
import { useDeleteWebhook, useToggleWebhook } from '../hooks/useIntegrations';
import type { ApiKeySummary, ApiUsage, WebhookEndpoint } from '../types/integrations.types';
import { quotaPercent } from '../utils/integrationStats';

/** HTTP status codes from 200 up to this are successful deliveries. */
const LAST_SUCCESS_STATUS = 299;
const MASK = '••••••••';

interface ApiAndWebhooksCardProps {
  apiKeys: readonly ApiKeySummary[];
  apiUsage: ApiUsage;
  webhooks: readonly WebhookEndpoint[];
  canManage: boolean;
  onAddWebhook: () => void;
}

export function ApiAndWebhooksCard({
  apiKeys,
  apiUsage,
  webhooks,
  canManage,
  onAddWebhook,
}: ApiAndWebhooksCardProps) {
  const format = useFormatters();
  const toggle = useToggleWebhook();
  const remove = useDeleteWebhook();
  const [deleting, setDeleting] = useState<WebhookEndpoint | null>(null);
  const usage = quotaPercent(apiUsage);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">API keys & webhooks</CardTitle>
          <CardDescription className="text-[13px]">
            For your own systems: call the HRMS API, or get HR events pushed to you as they happen
          </CardDescription>
        </div>
        {canManage && (
          <Button size="sm" onClick={onAddWebhook}>
            <Plus aria-hidden />
            Add webhook
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {apiKeys.map((key) => (
            <div key={key.id} className="flex min-w-0 items-start gap-3 rounded-xl border p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <KeyRound className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-semibold">{key.label}</p>
                  <StatusBadge
                    tone={API_KEY_ENVIRONMENT_META[key.environment].tone}
                    label={API_KEY_ENVIRONMENT_META[key.environment].label}
                    dot={false}
                  />
                </div>
                <p className="truncate font-mono text-xs">
                  {key.prefix}
                  {MASK}
                  {key.last4}
                </p>
                <p className="text-xs text-muted-foreground">
                  Created {format.date(key.createdAt)}
                  {key.lastUsedAt && ` · used ${formatTimeAgo(key.lastUsedAt)}`}
                </p>
                <p className="text-xs text-muted-foreground">Managed on the server</p>
              </div>
            </div>
          ))}
          <div className="rounded-xl border p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] font-medium">API calls today</p>
              <p className="text-sm font-semibold tabular-nums">{usage}%</p>
            </div>
            <ProgressBar
              className="mt-2"
              value={usage}
              label="API calls against the daily quota"
              barClassName={usage >= API_QUOTA_WARNING_PERCENT ? 'bg-warning' : undefined}
            />
            <p className="mt-2 text-xs text-muted-foreground tabular-nums">
              {format.number(apiUsage.callsToday)} of {format.number(apiUsage.dailyQuota)} · resets
              at midnight
            </p>
          </div>
        </div>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Webhook endpoints
          </h3>
          {webhooks.length === 0 ? (
            <EmptyState
              icon={Webhook}
              title="No webhooks yet"
              description="Add an endpoint to receive events such as new joiners or finalised payroll."
            />
          ) : (
            <ul className="divide-y rounded-xl border">
              {webhooks.map((webhook) => {
                const status = WEBHOOK_STATUS_META[webhook.status];
                const delivery = webhook.lastDelivery;
                const delivered = delivery && delivery.httpStatus <= LAST_SUCCESS_STATUS;
                return (
                  <li
                    key={webhook.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <p className="min-w-0 truncate font-mono text-[13px]" title={webhook.url}>
                          {webhook.url}
                        </p>
                        <StatusBadge tone={status.tone} label={status.label} />
                      </div>
                      {webhook.description && (
                        <p className="text-xs text-muted-foreground">{webhook.description}</p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {webhook.events.map((event) => (
                          <Badge key={event} variant="secondary" className="text-[11px]">
                            {WEBHOOK_EVENT_LABELS[event]}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {delivery ? (
                          <>
                            Last delivery {formatTimeAgo(delivery.at)} ·{' '}
                            <span className={delivered ? 'text-success' : 'text-destructive'}>
                              HTTP {delivery.httpStatus}
                            </span>
                          </>
                        ) : (
                          'No deliveries yet'
                        )}
                        {` · added by ${webhook.createdBy}`}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Switch
                          checked={webhook.status !== 'PAUSED'}
                          disabled={toggle.isPending}
                          onCheckedChange={() => toggle.mutate(webhook)}
                          aria-label={`Deliver events to ${webhook.url}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${webhook.url}`}
                          onClick={() => setDeleting(webhook)}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </CardContent>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Remove this webhook?"
        description={
          deleting && (
            <>
              <span className="font-mono break-all">{deleting.url}</span> stops receiving events
              straight away. Deliveries already queued are dropped.
            </>
          )
        }
        confirmLabel="Remove"
        destructive
        onConfirm={() => deleting && remove.mutateAsync(deleting)}
      />
    </Card>
  );
}
