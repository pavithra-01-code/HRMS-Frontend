import { useState } from 'react';
import { Link } from 'react-router';

import { LoadingState } from '@/components/feedback/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { configurationWorkspacePath } from '../constants/globalPayroll.constants';
import {
  useConfigurationProfileLifecycle,
  useGlobalPayrollConfigurationProfile,
} from '../hooks/useGlobalPayroll';
import {
  countryFlagEmoji,
  formatShortDate,
  templateStatusTone,
} from '../utils/status';

interface ConfigurationProfileDrawerProps {
  profileId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (id: string) => void;
  initialTab?: string;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words text-foreground">{value || '—'}</dd>
    </div>
  );
}

export function ConfigurationProfileDrawer({
  profileId,
  open,
  onOpenChange,
  onEdit,
  initialTab = 'overview',
}: ConfigurationProfileDrawerProps) {
  const detail = useGlobalPayrollConfigurationProfile(open ? profileId : null);
  const lifecycle = useConfigurationProfileLifecycle();
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const profile = detail.data;

  async function runLifecycle(action: 'validate' | 'publish') {
    if (!profile) return;
    setActionError(null);
    setActionMessage(null);
    try {
      const result = (await lifecycle.mutateAsync({ id: profile.id, action })) as {
        errors?: string[];
        warnings?: string[];
      } | undefined;
      if (action === 'validate' && result && ('errors' in result || 'warnings' in result)) {
        const errors = result.errors ?? [];
        const warnings = result.warnings ?? [];
        if (errors.length > 0) {
          setActionError(errors.join(' '));
          return;
        }
        setActionMessage(
          warnings.length > 0
            ? `Validated with warnings: ${warnings.join(' ')}`
            : 'Profile validated.',
        );
        return;
      }
      setActionMessage(action === 'publish' ? 'Profile published.' : 'Done.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  const workspaceHref = profile
    ? `${configurationWorkspacePath('global-components')}&organizationId=${encodeURIComponent(profile.organizationId)}&legalEntityId=${encodeURIComponent(profile.legalEntityId)}&countryPackId=${encodeURIComponent(profile.countryPackId)}&templateId=${encodeURIComponent(profile.configurationTemplateId)}&templateVersionId=${encodeURIComponent(profile.configurationTemplateVersionId)}&profileId=${encodeURIComponent(profile.id)}`
    : configurationWorkspacePath();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[480px]" overlayClassName="bg-black/40">
        <SheetHeader className="space-y-2 border-b px-6 py-4">
          <div className="flex items-start gap-2.5 pr-6">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-lg">
              {profile ? countryFlagEmoji(profile.countryCode) : '🌐'}
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-base leading-snug">
                {profile?.legalEntityName ?? 'Configuration Profile'}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {profile
                  ? `${profile.countryCode} · ${profile.currencyCode} · ${profile.versionLabel} (${profile.status})`
                  : 'Loading profile…'}
              </SheetDescription>
            </div>
          </div>
          {profile ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => onEdit(profile.id)}>
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={lifecycle.isPending}
                onClick={() => void runLifecycle('validate')}
              >
                Validate
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={lifecycle.isPending}
                onClick={() => void runLifecycle('publish')}
              >
                Publish
              </Button>
              <Button type="button" size="sm" variant="secondary" asChild>
                <Link to={workspaceHref}>Open Workspace</Link>
              </Button>
            </div>
          ) : null}
          {actionError ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1.5 text-xs">
              {actionError}
            </p>
          ) : null}
          {actionMessage ? (
            <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1.5 text-xs">
              {actionMessage}
            </p>
          ) : null}
        </SheetHeader>

        {detail.isLoading ? (
          <LoadingState label="Loading profile…" />
        ) : detail.isError ? (
          <p className="p-4 text-sm text-destructive">{getErrorMessage(detail.error)}</p>
        ) : profile ? (
          <Tabs defaultValue={initialTab} className="flex h-[calc(100%-7rem)] flex-col">
            <TabsList className="mx-6 mt-3 grid w-auto grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="modules">Modules</TabsTrigger>
              <TabsTrigger value="audit">Audit</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="flex-1 overflow-y-auto px-6 py-4">
              <dl>
                <DetailRow label="Organization" value={profile.organizationName} />
                <DetailRow
                  label="Legal entity"
                  value={`${profile.legalEntityName} (${profile.legalEntityCode})`}
                />
                <DetailRow
                  label="Country pack"
                  value={`${profile.countryPackName} · ${profile.countryPackVersionLabel}`}
                />
                <DetailRow
                  label="Template"
                  value={`${profile.configurationTemplateName} · ${profile.templateVersionLabel}`}
                />
                <DetailRow label="Currency" value={profile.currencyCode} />
                <DetailRow label="Status" value={profile.status} />
                <DetailRow label="Readiness" value={`${profile.readinessPercentage}%`} />
                <DetailRow label="Message" value={profile.readinessMessage} />
                <DetailRow label="Effective from" value={profile.effectiveFrom} />
                <DetailRow label="Effective to" value={profile.effectiveTo} />
                <DetailRow label="Created" value={formatShortDate(profile.createdDate)} />
                <DetailRow label="Updated" value={formatShortDate(profile.lastUpdated)} />
              </dl>
              <div className="mt-3 flex items-center gap-2">
                <StatusBadge label={profile.status} tone={templateStatusTone(profile.status)} />
                <span className="text-xs text-muted-foreground">
                  {profile.configuredModuleCount}/{profile.mandatoryModuleCount} mandatory modules
                  configured · {profile.pendingModuleCount} pending
                </span>
              </div>
            </TabsContent>
            <TabsContent value="modules" className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="space-y-2">
                {(profile.modules ?? []).map((m) => (
                  <li
                    key={m.moduleKey}
                    className="rounded-md border px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{m.title}</span>
                      <StatusBadge label={m.status} tone={templateStatusTone(m.status)} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {m.group}
                      {m.isMandatory ? ' · Mandatory' : ''}
                      {m.summary ? ` · ${m.summary}` : ''}
                    </p>
                  </li>
                ))}
                {(profile.modules ?? []).length === 0 ? (
                  <li className="text-sm text-muted-foreground">No module readiness rows.</li>
                ) : null}
              </ul>
            </TabsContent>
            <TabsContent value="audit" className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="space-y-2">
                {(profile.activities ?? []).map((a) => (
                  <li key={a.id} className="rounded-md border px-3 py-2 text-sm">
                    <p className="font-medium">{a.action}</p>
                    <p className="text-xs text-muted-foreground">{a.summary}</p>
                    <p className="text-xs text-muted-foreground">{formatShortDate(a.createdDate)}</p>
                  </li>
                ))}
                {(profile.activities ?? []).length === 0 ? (
                  <li className="text-sm text-muted-foreground">No activity yet.</li>
                ) : null}
              </ul>
            </TabsContent>
          </Tabs>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
