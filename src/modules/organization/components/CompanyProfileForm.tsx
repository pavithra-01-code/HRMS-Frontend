import { CalendarRange, Wand2 } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { SettingsSaveBar, useReportDirty } from '@/modules/settings';
import { useClientConfig } from '@/stores/client/client.store';

import {
  COMPANY_SIZE_OPTIONS,
  CURRENCIES,
  CURRENCY_OPTIONS,
  INDUSTRY_OPTIONS,
  MONTH_NAMES,
  MONTH_OPTIONS,
} from '../constants/orgSettings.constants';
import { useUpdateCompanyProfile } from '../hooks/useOrgSettings';
import {
  companyProfileSchema,
  type CompanyProfileInput,
  type CompanyProfileValues,
} from '../schemas/orgSettings.schema';
import type { CompanyProfile } from '../types/orgSettings.types';
import { fiscalYearRange } from '../utils/orgSettings';

const FORM_ID = 'company-profile-form';

const toFormValues = (profile: CompanyProfile): CompanyProfileInput => ({
  displayName: profile.displayName,
  legalName: profile.legalName,
  industry: profile.industry,
  companySize: profile.companySize,
  website: profile.website,
  fiscalYearStartMonth: String(profile.fiscalYearStartMonth),
  currency: profile.currency,
});

interface CompanyProfileFormProps {
  profile: CompanyProfile;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function CompanyProfileForm({ profile, canEdit, onDirtyChange }: CompanyProfileFormProps) {
  const format = useFormatters();
  const { locale } = useClientConfig();
  const update = useUpdateCompanyProfile();
  const values = useMemo(() => toFormValues(profile), [profile]);
  const form = useZodForm<CompanyProfileInput, CompanyProfileValues>(companyProfileSchema, {
    values,
  });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const startMonth = Number(useWatch({ control: form.control, name: 'fiscalYearStartMonth' }));
  const fiscal = fiscalYearRange(startMonth || profile.fiscalYearStartMonth, new Date());
  const clientCurrency = CURRENCIES.find((currency) => currency === locale.currency);

  const applyClientDefaults = () => {
    form.setValue('fiscalYearStartMonth', String(locale.fiscalYearStartMonth), {
      shouldDirty: true,
    });
    if (clientCurrency) form.setValue('currency', clientCurrency, { shouldDirty: true });
  };

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await update.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form
        id={FORM_ID}
        onSubmit={submit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Company</CardTitle>
              <CardDescription>
                The name people see across the product, and the legal name on letters and payslips.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="displayName" label="Company name" required disabled={!canEdit} />
              <TextField name="legalName" label="Legal name" required disabled={!canEdit} />
              <SelectField
                name="industry"
                label="Industry"
                required
                options={INDUSTRY_OPTIONS}
                disabled={!canEdit}
              />
              <SelectField
                name="companySize"
                label="Company size"
                required
                options={COMPANY_SIZE_OPTIONS}
                disabled={!canEdit}
              />
              <TextField
                name="website"
                label="Website"
                type="url"
                required
                placeholder="https://www.example.com"
                className="sm:col-span-2"
                disabled={!canEdit}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Finance defaults</CardTitle>
              <CardDescription>
                Drive leave years, payroll periods, tax declarations and how amounts are shown.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                name="fiscalYearStartMonth"
                label="Fiscal year starts in"
                required
                options={MONTH_OPTIONS}
                disabled={!canEdit}
              />
              <SelectField
                name="currency"
                label="Default currency"
                required
                options={CURRENCY_OPTIONS}
                disabled={!canEdit}
              />
            </CardContent>
          </Card>

          <SettingsSaveBar
            formId={FORM_ID}
            dirty={dirty}
            pending={update.isPending}
            canEdit={canEdit}
            onDiscard={() => form.reset()}
            lastSaved={`Last saved ${format.dateTime(profile.updatedAt)} by ${profile.updatedBy}`}
          />
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarRange className="size-4 text-primary" aria-hidden />
                {fiscal.label}
              </CardTitle>
              <CardDescription className="text-[13px]">
                {format.date(fiscal.start)} – {format.date(fiscal.end)}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-[13px] text-muted-foreground">
              Leave balances reset and Form 16 is issued against this year. Changing the start month
              applies from the next fiscal year.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Client defaults</CardTitle>
              <CardDescription className="text-[13px]">
                From your tenant configuration.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="grid grid-cols-2 gap-3 text-[13px]">
                <div>
                  <dt className="text-xs text-muted-foreground">Fiscal year</dt>
                  <dd className="font-medium">
                    From {MONTH_NAMES[locale.fiscalYearStartMonth - 1] ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Currency</dt>
                  <dd className="font-medium">{locale.currency}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Timezone</dt>
                  <dd className="truncate font-medium">{locale.timezone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Number format</dt>
                  <dd className="font-medium">{locale.numberLocale}</dd>
                </div>
              </dl>
              {canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={applyClientDefaults}
                >
                  <Wand2 aria-hidden />
                  Apply client defaults
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </form>
    </FormProvider>
  );
}
