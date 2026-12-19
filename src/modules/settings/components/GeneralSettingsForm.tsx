import { Globe2, Wand2 } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useClientConfig } from '@/stores/client/client.store';
import { formatDate } from '@/utils/date/formatDate';
import { formatNumber } from '@/utils/format/formatNumber';

import {
  DATE_FORMATS,
  LANGUAGE_OPTIONS,
  NUMBER_FORMAT_LABELS,
  NUMBER_FORMATS,
  SYSTEM_TIMEZONE_OPTIONS,
  TIME_FORMAT_LABELS,
  TIME_FORMATS,
  WEEK_START_OPTIONS,
} from '../constants/system.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveGeneral } from '../hooks/useSystemSettings';
import {
  generalSettingsSchema,
  type GeneralSettingsInput,
  type GeneralSettingsValues,
} from '../schemas/system.schema';
import type { GeneralSettings, SettingsStamp } from '../types/system.types';
import { weekStartFromIndex } from '../utils/systemSettings';

import { SettingsSaveBar } from './SettingsSaveBar';

const FORM_ID = 'general-settings-form';
const SAMPLE_NUMBER = 12_345_678.5;

const DATE_FORMAT_OPTIONS = DATE_FORMATS.map((pattern) => ({ value: pattern, label: pattern }));
const TIME_FORMAT_OPTIONS = TIME_FORMATS.map((pattern) => ({
  value: pattern,
  label: TIME_FORMAT_LABELS[pattern],
}));
const NUMBER_FORMAT_OPTIONS = NUMBER_FORMATS.map((locale) => ({
  value: locale,
  label: NUMBER_FORMAT_LABELS[locale],
}));

const toFormValues = (settings: GeneralSettings): GeneralSettingsInput => ({
  language: settings.language,
  timezone: settings.timezone,
  dateFormat: settings.dateFormat,
  timeFormat: settings.timeFormat,
  numberFormat: settings.numberFormat,
  weekStart: settings.weekStart,
});

const supported = (options: readonly { value: string }[], value: string) =>
  options.some((option) => option.value === value);

interface GeneralSettingsFormProps {
  settings: GeneralSettings & SettingsStamp;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function GeneralSettingsForm({
  settings,
  canEdit,
  onDirtyChange,
}: GeneralSettingsFormProps) {
  const format = useFormatters();
  const { locale } = useClientConfig();
  const save = useSaveGeneral();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<GeneralSettingsInput, GeneralSettingsValues>(generalSettingsSchema, {
    values,
  });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const watched = useWatch({ control: form.control });
  const now = new Date();
  const timezone = watched.timezone ?? settings.timezone;

  const applyClientDefaults = () => {
    const options = { shouldDirty: true };
    if (supported(LANGUAGE_OPTIONS, locale.language)) {
      form.setValue('language', locale.language, options);
    }
    if (supported(SYSTEM_TIMEZONE_OPTIONS, locale.timezone)) {
      form.setValue('timezone', locale.timezone, options);
    }
    const dateFormat = DATE_FORMATS.find((pattern) => pattern === locale.dateFormat);
    if (dateFormat) form.setValue('dateFormat', dateFormat, options);
    const timeFormat = TIME_FORMATS.find((pattern) => pattern === locale.timeFormat);
    if (timeFormat) form.setValue('timeFormat', timeFormat, options);
    const numberFormat = NUMBER_FORMATS.find((item) => item === locale.numberLocale);
    if (numberFormat) form.setValue('numberFormat', numberFormat, options);
    form.setValue('weekStart', weekStartFromIndex(locale.weekStartsOn), options);
  };

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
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
              <CardTitle>Language &amp; region</CardTitle>
              <CardDescription>
                Defaults for everyone; people can override language and timezone in their profile.
              </CardDescription>
            </CardHeader>
            <fieldset disabled={!canEdit} className="min-w-0">
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField name="language" label="Language" required options={LANGUAGE_OPTIONS} />
                <SelectField
                  name="timezone"
                  label="Timezone"
                  required
                  options={SYSTEM_TIMEZONE_OPTIONS}
                />
                <SelectField
                  name="dateFormat"
                  label="Date format"
                  required
                  options={DATE_FORMAT_OPTIONS}
                />
                <SelectField
                  name="timeFormat"
                  label="Time format"
                  required
                  options={TIME_FORMAT_OPTIONS}
                />
                <SelectField
                  name="numberFormat"
                  label="Number format"
                  required
                  options={NUMBER_FORMAT_OPTIONS}
                />
                <SelectField
                  name="weekStart"
                  label="Week starts on"
                  required
                  options={WEEK_START_OPTIONS}
                />
              </CardContent>
            </fieldset>
          </Card>

          <SettingsSaveBar
            formId={FORM_ID}
            dirty={dirty}
            pending={save.isPending}
            canEdit={canEdit}
            onDiscard={() => form.reset()}
            lastSaved={`Last saved ${format.dateTime(settings.updatedAt)} by ${settings.updatedBy}`}
          />
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe2 className="size-4 text-primary" aria-hidden />
                Preview
              </CardTitle>
              <CardDescription className="text-[13px]">
                How the app shows dates and numbers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2.5 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="truncate font-medium">
                    {formatDate(now, watched.dateFormat ?? settings.dateFormat, {
                      timeZone: timezone,
                    })}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="truncate font-medium">
                    {formatDate(now, watched.timeFormat ?? settings.timeFormat, {
                      timeZone: timezone,
                    })}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Number</dt>
                  <dd className="truncate font-medium tabular-nums">
                    {formatNumber(SAMPLE_NUMBER, watched.numberFormat ?? settings.numberFormat)}
                  </dd>
                </div>
              </dl>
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
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Language</dt>
                  <dd className="truncate font-medium">{locale.language}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Timezone</dt>
                  <dd className="truncate font-medium">{locale.timezone}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Date format</dt>
                  <dd className="truncate font-medium">{locale.dateFormat}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Numbers</dt>
                  <dd className="truncate font-medium">{locale.numberLocale}</dd>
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
