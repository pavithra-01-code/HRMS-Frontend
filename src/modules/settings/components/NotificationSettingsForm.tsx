import { Lock, MailCheck } from 'lucide-react';
import { Fragment, useMemo } from 'react';
import { Controller, FormProvider, useWatch } from 'react-hook-form';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  CHANNEL_LABELS,
  CHANNELS,
  DOMAIN_STATUS_META,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
} from '../constants/system.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveNotifications } from '../hooks/useSystemSettings';
import {
  notificationSettingsSchema,
  type NotificationSettingsInput,
  type NotificationSettingsValues,
} from '../schemas/system.schema';
import type { NotificationSettings, SettingsStamp } from '../types/system.types';

import { SettingsSaveBar } from './SettingsSaveBar';
import { SettingSwitch } from './SettingSwitch';

const FORM_ID = 'notification-settings-form';

const toFormValues = (settings: NotificationSettings): NotificationSettingsInput => ({
  channels: { ...settings.channels },
  events: settings.events.map((event) => ({
    key: event.key,
    email: event.email,
    sms: event.sms,
    inApp: event.inApp,
    whatsapp: event.whatsapp,
  })),
  senderName: settings.senderName,
  senderEmail: settings.senderEmail,
});

interface NotificationSettingsFormProps {
  settings: NotificationSettings & SettingsStamp;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function NotificationSettingsForm({
  settings,
  canEdit,
  onDirtyChange,
}: NotificationSettingsFormProps) {
  const format = useFormatters();
  const save = useSaveNotifications();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<NotificationSettingsInput, NotificationSettingsValues>(
    notificationSettingsSchema,
    { values },
  );
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const channels = useWatch({ control: form.control, name: 'channels' });
  const domainStatus = DOMAIN_STATUS_META[settings.domainStatus];

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-5">
        <fieldset
          disabled={!canEdit}
          className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]"
        >
          <div className="min-w-0 space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Channels</CardTitle>
                <CardDescription>
                  Turning a channel off stops every notification on it, whatever the events below
                  say.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                {CHANNELS.map((channel) => (
                  <SettingSwitch
                    key={channel}
                    name={`channels.${channel}`}
                    label={CHANNEL_LABELS[channel]}
                  />
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Events</CardTitle>
                <CardDescription>
                  Who hears about what, and how. Locked channels are required for the event to work.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[30rem] text-[13px]">
                    <thead>
                      <tr className="border-b text-xs text-muted-foreground">
                        <th scope="col" className="px-6 pb-2 text-left font-medium">
                          Event
                        </th>
                        {CHANNELS.map((channel) => (
                          <th
                            key={channel}
                            scope="col"
                            className="w-20 px-2 pb-2 text-center font-medium"
                          >
                            {CHANNEL_LABELS[channel]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {NOTIFICATION_CATEGORIES.map((category) => {
                        const events = settings.events
                          .map((event, index) => ({ event, index }))
                          .filter(({ event }) => event.category === category);
                        if (!events.length) return null;
                        return (
                          <Fragment key={category}>
                            <tr>
                              <th
                                colSpan={CHANNELS.length + 1}
                                scope="rowgroup"
                                className="bg-muted/50 px-6 py-1.5 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
                              >
                                {NOTIFICATION_CATEGORY_LABELS[category]}
                              </th>
                            </tr>
                            {events.map(({ event, index }) => (
                              <tr key={event.key} className="border-b last:border-b-0">
                                <th scope="row" className="px-6 py-2 text-left font-normal">
                                  {event.label}
                                </th>
                                {CHANNELS.map((channel) => {
                                  const locked = event.locked.includes(channel);
                                  return (
                                    <td key={channel} className="px-2 py-2 text-center">
                                      <span className="inline-flex items-center gap-1">
                                        <Controller
                                          control={form.control}
                                          name={`events.${index}.${channel}`}
                                          render={({ field }) => (
                                            <Switch
                                              ref={field.ref}
                                              checked={Boolean(field.value)}
                                              onCheckedChange={field.onChange}
                                              onBlur={field.onBlur}
                                              disabled={locked || !channels[channel]}
                                              aria-label={`${event.label} by ${CHANNEL_LABELS[channel]}`}
                                            />
                                          )}
                                        />
                                        {locked && (
                                          <Lock
                                            className="size-3 text-muted-foreground"
                                            aria-label="Required"
                                          />
                                        )}
                                      </span>
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MailCheck className="size-4 text-primary" aria-hidden />
                Sender
              </CardTitle>
              <CardDescription className="text-[13px]">
                Emails go out from your own domain once it is verified.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TextField name="senderName" label="Sender name" required />
              <TextField name="senderEmail" label="Sender email" type="email" required />
              <div className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate font-mono text-[13px]">{settings.domain}</span>
                  <StatusBadge tone={domainStatus.tone} label={domainStatus.label} />
                </div>
                <ul className="space-y-1.5">
                  {settings.dnsRecords.map((record) => (
                    <li
                      key={record.type}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono text-muted-foreground">{record.type}</span>
                      <StatusBadge
                        tone={DOMAIN_STATUS_META[record.status].tone}
                        label={DOMAIN_STATUS_META[record.status].label}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </fieldset>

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
  );
}
