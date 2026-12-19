import { DatabaseBackup, Download, FileArchive } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  BACKUP_FREQUENCIES,
  BACKUP_FREQUENCY_OPTIONS,
  BACKUP_RETENTION_OPTIONS,
  EXPORT_STATUS_META,
} from '../constants/system.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useRequestExport, useSaveBackups } from '../hooks/useSystemSettings';
import {
  backupSettingsSchema,
  type BackupSettingsInput,
  type BackupSettingsValues,
} from '../schemas/system.schema';
import type { BackupSettings, SettingsStamp } from '../types/system.types';
import { nextBackupAt } from '../utils/systemSettings';
import { isValidTime } from '../utils/timeMasters';

import { SettingsSaveBar } from './SettingsSaveBar';

const FORM_ID = 'backup-settings-form';

const toFormValues = (settings: BackupSettings): BackupSettingsInput => ({
  frequency: settings.frequency,
  time: settings.time,
  retentionDays: String(settings.retentionDays),
});

interface BackupsTabProps {
  settings: BackupSettings & SettingsStamp;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function BackupsTab({ settings, canEdit, onDirtyChange }: BackupsTabProps) {
  const format = useFormatters();
  const save = useSaveBackups();
  const requestExport = useRequestExport();
  const [confirmExport, setConfirmExport] = useState(false);
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<BackupSettingsInput, BackupSettingsValues>(backupSettingsSchema, {
    values,
  });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const [frequencyValue, timeValue] = useWatch({
    control: form.control,
    name: ['frequency', 'time'],
  });
  const frequency =
    BACKUP_FREQUENCIES.find((item) => item === frequencyValue) ?? settings.frequency;
  const scheduled = frequency === 'DAILY' || frequency === 'WEEKLY';
  const time = timeValue && isValidTime(timeValue) ? timeValue : settings.time;
  const nextRun = nextBackupAt(frequency, time, new Date());
  const exporting = settings.exports.some((item) => item.status === 'PROCESSING');

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <FormProvider {...form}>
        <form id={FORM_ID} onSubmit={submit} noValidate className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Backups</CardTitle>
              <CardDescription>
                Encrypted snapshots of all HR and payroll data, kept in {settings.region}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <dl className="grid grid-cols-1 gap-3 rounded-lg bg-muted/50 p-4 text-[13px] sm:grid-cols-3">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Last backup</dt>
                  <dd className="truncate font-medium">{format.dateTime(settings.lastBackupAt)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Size</dt>
                  <dd className="font-medium tabular-nums">
                    {format.number(settings.lastBackupSizeMb)} MB
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Next backup</dt>
                  <dd className="truncate font-medium">{format.dateTime(nextRun)}</dd>
                </div>
              </dl>
              <fieldset
                disabled={!canEdit}
                className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3"
              >
                <SelectField
                  name="frequency"
                  label="Frequency"
                  required
                  options={BACKUP_FREQUENCY_OPTIONS}
                />
                {scheduled && <TextField name="time" label="At" type="time" required />}
                <SelectField
                  name="retentionDays"
                  label="Keep for"
                  required
                  options={BACKUP_RETENTION_OPTIONS}
                />
              </fieldset>
            </CardContent>
          </Card>

          <SettingsSaveBar
            formId={FORM_ID}
            dirty={dirty}
            pending={save.isPending}
            canEdit={canEdit}
            onDiscard={() => form.reset()}
            lastSaved={`Last saved ${format.dateTime(settings.updatedAt)} by ${settings.updatedBy}`}
          />
        </form>
      </FormProvider>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileArchive className="size-4 text-primary" aria-hidden />
            Full data export
          </CardTitle>
          <CardDescription className="text-[13px]">
            Every employee record, document and payroll run as CSV and PDF, in one encrypted ZIP.
            The link is emailed to you and expires after 7 days.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canEdit && (
            <Button
              type="button"
              className="w-full"
              disabled={exporting}
              onClick={() => setConfirmExport(true)}
            >
              <Download aria-hidden />
              {exporting ? 'Export in progress' : 'Export all data'}
            </Button>
          )}
          {settings.exports.length ? (
            <ul className="divide-y rounded-lg border">
              {settings.exports.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0 text-[13px]">
                    <p className="truncate font-medium">{format.dateTime(item.requestedAt)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.requestedBy}
                      {item.sizeMb !== undefined && ` · ${format.number(item.sizeMb)} MB`}
                    </p>
                  </div>
                  <StatusBadge
                    tone={EXPORT_STATUS_META[item.status].tone}
                    label={EXPORT_STATUS_META[item.status].label}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <DatabaseBackup className="size-4" aria-hidden />
              No exports yet.
            </p>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmExport}
        onOpenChange={setConfirmExport}
        title="Export all company data?"
        description="This includes salaries, bank details and identity documents for every employee. Only request it for a migration or audit; the request is logged."
        confirmLabel="Request export"
        onConfirm={() => requestExport.mutateAsync(undefined)}
      />
    </div>
  );
}
