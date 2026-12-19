import { ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  MFA_MODE_OPTIONS,
  MFA_MODES,
  ROLE_LABELS,
  SECURITY_LIMITS,
  SSO_PROVIDER_OPTIONS,
} from '../constants/system.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveSecurity } from '../hooks/useSystemSettings';
import {
  securitySettingsSchema,
  type SecuritySettingsInput,
  type SecuritySettingsValues,
} from '../schemas/system.schema';
import type { SecuritySettings, SettingsStamp } from '../types/system.types';
import { mfaCoverage } from '../utils/systemSettings';

import { IpAllowListField } from './IpAllowListField';
import { SettingsSaveBar } from './SettingsSaveBar';
import { SettingSwitch } from './SettingSwitch';

const FORM_ID = 'security-settings-form';

const toFormValues = (settings: SecuritySettings): SecuritySettingsInput => ({
  passwordMinLength: settings.passwordMinLength,
  requireUppercase: settings.requireUppercase,
  requireNumber: settings.requireNumber,
  requireSymbol: settings.requireSymbol,
  passwordExpiryDays: settings.passwordExpiryDays,
  passwordHistory: settings.passwordHistory,
  mfa: settings.mfa.map((item) => ({ role: item.role, mode: item.mode })),
  sessionIdleMinutes: settings.sessionIdleMinutes,
  ipRestriction: settings.ipRestriction,
  ipAllowList: [...settings.ipAllowList],
  ssoProvider: settings.ssoProvider,
  ssoEnforced: settings.ssoEnforced,
});

interface SecuritySettingsFormProps {
  settings: SecuritySettings & SettingsStamp;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function SecuritySettingsForm({
  settings,
  canEdit,
  onDirtyChange,
}: SecuritySettingsFormProps) {
  const format = useFormatters();
  const save = useSaveSecurity();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<SecuritySettingsInput, SecuritySettingsValues>(securitySettingsSchema, {
    values,
  });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const [mfaValues, ipRestriction] = useWatch({
    control: form.control,
    name: ['mfa', 'ipRestriction'],
  });
  const coverage = mfaCoverage(
    settings.mfa.map((item, index) => ({
      ...item,
      mode: MFA_MODES.find((mode) => mode === mfaValues[index]?.mode) ?? item.mode,
    })),
  );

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
        <fieldset disabled={!canEdit} className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Password policy</CardTitle>
              <CardDescription>Applies at each person&apos;s next password change.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <TextField name="passwordMinLength" label="Minimum length" type="number" required />
              <TextField
                name="passwordExpiryDays"
                label="Expires after (days)"
                type="number"
                required
                description="0 = never"
              />
              <TextField
                name="passwordHistory"
                label="Can't reuse last"
                type="number"
                required
                description="Passwords"
              />
              <div className="grid grid-cols-1 gap-3 sm:col-span-3 sm:grid-cols-3">
                <SettingSwitch name="requireUppercase" label="Uppercase letter" />
                <SettingSwitch name="requireNumber" label="Number" />
                <SettingSwitch name="requireSymbol" label="Symbol" />
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                Multi-factor authentication
                <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                  <ShieldCheck className="size-3.5" aria-hidden />
                  {coverage}% of people must use MFA
                </span>
              </CardTitle>
              <CardDescription>Authenticator app or SMS one-time code, per role.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {settings.mfa.map((item, index) => (
                <SelectField
                  key={item.role}
                  name={`mfa.${index}.mode`}
                  label={ROLE_LABELS[item.role]}
                  required
                  options={MFA_MODE_OPTIONS}
                  description={`${format.number(item.users)} ${item.users === 1 ? 'person' : 'people'}`}
                />
              ))}
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Sessions &amp; network</CardTitle>
              <CardDescription>
                Idle sessions sign out automatically; the allow-list limits where people can sign in
                from.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TextField
                name="sessionIdleMinutes"
                label="Sign out after idle (minutes)"
                type="number"
                required
                description={`Between ${SECURITY_LIMITS.idleMin} and ${SECURITY_LIMITS.idleMax} minutes.`}
              />
              <SettingSwitch
                name="ipRestriction"
                label="Restrict sign-in to the allow-list"
                description="Sign-ins from any other network are blocked."
              />
              <fieldset disabled={!ipRestriction} className="min-w-0 disabled:opacity-60">
                <IpAllowListField
                  name="ipAllowList"
                  label="Allowed addresses"
                  max={SECURITY_LIMITS.allowListMax}
                  description="Office egress IPs and VPN ranges. Press Enter to add."
                />
              </fieldset>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Single sign-on</CardTitle>
              <CardDescription>
                Let people sign in with their work account. Enforcing it turns off passwords for
                everyone except super admins.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <SelectField
                name="ssoProvider"
                label="Identity provider"
                required
                options={SSO_PROVIDER_OPTIONS}
              />
              <SettingSwitch
                name="ssoEnforced"
                label="Enforce SSO"
                description="Super admins keep password sign-in as a break-glass path."
              />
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
