import { RotateCcw, Send, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { THEME_PRESET_KEYS, THEME_PRESETS } from '@/client/themes';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { UnsavedChangesDialog } from '@/components/dialogs/UnsavedChangesDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermission } from '@/hooks/auth/usePermission';
import { useUnsavedChangesGuard } from '@/hooks/forms/useUnsavedChangesGuard';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { formatFileSize } from '@/utils/format/formatFileSize';

import { AssetField } from '../components/branding/AssetField';
import { BrandPreview } from '../components/branding/BrandPreview';
import { BrandVersionHistory } from '../components/branding/BrandVersionHistory';
import { ColorField } from '../components/branding/ColorField';
import { LoginSettingsFields } from '../components/branding/LoginSettingsFields';
import {
  BRAND_ASSET_SLOTS,
  BRANDING_LIMITS,
  CORNER_RADII,
  CORNER_RADIUS_OPTIONS,
  THEME_PRESET_OPTIONS,
  THEME_PRESET_PRIMARY,
} from '../constants/branding.constants';
import { CUSTOMIZATION_ROUTES } from '../constants/customization.constants';
import { useBrandingOverview, usePublishBranding, useRestoreBranding } from '../hooks/useBranding';
import {
  brandingSchema,
  type BrandingInput,
  type BrandingValues,
} from '../schemas/branding.schema';
import type { BrandingVersion } from '../types/branding.types';
import { brandingChanges, settingsFromForm, summarizeChanges } from '../utils/branding';

const FORM_ID = 'branding-form';

/** SA-15: the tenant's logo, colours and sign-in page, previewed live and published as versions. */
export default function ThemeBrandingPage() {
  const title = useNavItemLabel(CUSTOMIZATION_ROUTES.branding, 'Theme & Branding');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canEdit = can(PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING);
  const overview = useBrandingOverview();
  const publish = usePublishBranding();
  const restore = useRestoreBranding();
  const [resetting, setResetting] = useState(false);
  const [restoring, setRestoring] = useState<BrandingVersion | null>(null);

  const live = overview.data?.history[0];
  const form = useZodForm<BrandingInput, BrandingValues>(brandingSchema, {
    values: live?.settings,
  });
  const dirty = form.formState.isDirty;
  const blocker = useUnsavedChangesGuard(dirty);
  const watched = useWatch({ control: form.control });
  const draft = live ? settingsFromForm(watched, live.settings) : undefined;
  const changes = live && draft ? brandingChanges(live.settings, draft) : [];

  const submit = form.handleSubmit(async (values) => {
    await publish.mutateAsync(values);
  });

  const applyPreset = (value: string) => {
    const preset = THEME_PRESET_KEYS.find((key) => key === value);
    if (!preset) return;
    form.setValue('primaryColor', THEME_PRESET_PRIMARY[preset], { shouldDirty: true });
    const radius = CORNER_RADII.find((item) => item === THEME_PRESETS[preset].radius);
    if (radius) form.setValue('radius', radius, { shouldDirty: true });
  };

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        titleAdornment={
          live &&
          (dirty ? (
            <StatusBadge tone="warning" label="Draft changes" />
          ) : (
            <StatusBadge tone="success" label={`Live · v${live.version}`} />
          ))
        }
        description={
          <>
            Logo, colours and sign-in page for everyone in your organisation. Edits stay in draft
            until you publish.
            {live && (
              <span className="mt-0.5 block text-xs">
                Last published by {live.publishedBy} on {format.dateTime(live.publishedAt)}
              </span>
            )}
          </>
        }
        actions={
          canEdit &&
          live && (
            <>
              <Button variant="outline" onClick={() => setResetting(true)}>
                <RotateCcw aria-hidden />
                Reset to default
              </Button>
              {dirty && (
                <Button variant="ghost" onClick={() => form.reset()}>
                  <Undo2 aria-hidden />
                  Discard
                </Button>
              )}
              <Button type="submit" form={FORM_ID} disabled={!dirty || publish.isPending}>
                <Send aria-hidden />
                Publish changes
              </Button>
            </>
          )
        }
      />

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <FormProvider {...form}>
            <form
              id={FORM_ID}
              onSubmit={submit}
              noValidate
              className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]"
            >
              <div className="min-w-0 space-y-5">
                {dirty && changes.length > 0 && (
                  <div
                    role="status"
                    className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm"
                  >
                    <span className="font-semibold">
                      {changes.length} unpublished {changes.length === 1 ? 'change' : 'changes'}:
                    </span>{' '}
                    {summarizeChanges(changes, 4)}
                  </div>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Identity</CardTitle>
                    <CardDescription>
                      The product name appears in the browser tab, emails and the sign-in page.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField
                      name="companyName"
                      label="Company name"
                      required
                      disabled={!canEdit}
                    />
                    <TextField
                      name="productName"
                      label="Product name"
                      required
                      disabled={!canEdit}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Colours & theme</CardTitle>
                    <CardDescription>
                      Picking a preset sets its colour and corner style; fine-tune the colour after.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <ColorField name="primaryColor" label="Primary colour" disabled={!canEdit} />
                    </div>
                    <SelectField
                      name="theme"
                      label="Theme preset"
                      options={THEME_PRESET_OPTIONS}
                      onValueChange={applyPreset}
                      disabled={!canEdit}
                    />
                    <SelectField
                      name="radius"
                      label="Corner radius"
                      options={CORNER_RADIUS_OPTIONS}
                      disabled={!canEdit}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Logos</CardTitle>
                    <CardDescription>
                      Images up to {formatFileSize(BRANDING_LIMITS.assetMaxBytes)}. Transparent
                      backgrounds work best.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    {BRAND_ASSET_SLOTS.map((slot) => (
                      <AssetField key={slot} slot={slot} disabled={!canEdit} />
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Sign-in page</CardTitle>
                    <CardDescription>What people see before they sign in.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <LoginSettingsFields disabled={!canEdit} />
                  </CardContent>
                </Card>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:sticky xl:top-20 xl:grid-cols-1">
                {draft && <BrandPreview settings={draft} />}
                <BrandVersionHistory
                  history={loaded.history}
                  canRestore={canEdit}
                  onRestore={setRestoring}
                />
              </div>
            </form>
          </FormProvider>
        )}
      </QueryState>

      <ConfirmDialog
        open={resetting}
        onOpenChange={setResetting}
        title="Reset to the product defaults?"
        description="The form is filled with the default name, logos, colours and sign-in page. Nothing changes for users until you publish."
        confirmLabel="Reset form"
        onConfirm={() => {
          if (overview.data) form.reset(overview.data.defaults, { keepDefaultValues: true });
        }}
      />
      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => !open && setRestoring(null)}
        title={restoring ? `Restore version ${restoring.version}?` : 'Restore version?'}
        description={
          restoring &&
          `“${restoring.summary}” by ${restoring.publishedBy} is published again as a new version and goes live immediately.${dirty ? ' Your unpublished edits are discarded.' : ''}`
        }
        confirmLabel="Restore and publish"
        onConfirm={() => restoring && restore.mutateAsync(restoring)}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </PageTransition>
  );
}
