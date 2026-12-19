import { useId } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { TextField } from '@/components/forms/TextField';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/cn';

import {
  LOGIN_VARIANT_META,
  LOGIN_VARIANTS,
  SSO_PROVIDER_META,
  SSO_PROVIDERS,
} from '../../constants/branding.constants';
import type { LoginVariant, SsoProvider } from '../../types/branding.types';

const isSsoList = (value: unknown): value is SsoProvider[] =>
  Array.isArray(value) &&
  value.every((item) => SSO_PROVIDERS.some((provider) => provider === item));

function VariantSketch({ variant }: { variant: LoginVariant }) {
  return (
    <span
      className="flex h-12 w-20 shrink-0 overflow-hidden rounded-md border bg-muted/60"
      aria-hidden
    >
      {variant === 'split' ? (
        <>
          <span className="w-1/2 bg-brand-gradient" />
          <span className="flex flex-1 items-center justify-center">
            <span className="h-6 w-6 rounded-sm bg-card shadow-xs" />
          </span>
        </>
      ) : (
        <span className="flex flex-1 items-center justify-center">
          <span className="h-7 w-8 rounded-sm bg-card shadow-xs" />
        </span>
      )}
    </span>
  );
}

export function LoginSettingsFields({ disabled }: { disabled?: boolean }) {
  const idPrefix = useId();
  const { control } = useFormContext();
  const variant = useController({ name: 'login.variant', control, disabled });
  const sso = useController({ name: 'login.ssoProviders', control, disabled });
  const providers = isSsoList(sso.field.value) ? sso.field.value : [];

  const toggle = (provider: SsoProvider, on: boolean) =>
    sso.field.onChange(
      on ? [...providers, provider] : providers.filter((item) => item !== provider),
    );

  return (
    <div className="grid gap-5">
      <TextField
        name="login.tagline"
        label="Tagline"
        description="Shown under the product name on the sign-in page."
        placeholder="e.g. People operations, simplified."
        disabled={disabled}
      />

      <div className="grid gap-2">
        <Label id={`${idPrefix}-variant`}>Layout</Label>
        <RadioGroup
          aria-labelledby={`${idPrefix}-variant`}
          value={typeof variant.field.value === 'string' ? variant.field.value : ''}
          onValueChange={variant.field.onChange}
          disabled={variant.field.disabled}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {LOGIN_VARIANTS.map((option) => (
            <label
              key={option}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/40',
                variant.field.value === option && 'border-primary bg-primary/5',
              )}
            >
              <RadioGroupItem value={option} />
              <VariantSketch variant={option} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  {LOGIN_VARIANT_META[option].label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {LOGIN_VARIANT_META[option].description}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </div>

      <div className="grid gap-2">
        <Label>Single sign-on buttons</Label>
        <ul className="divide-y rounded-lg border">
          {SSO_PROVIDERS.map((provider) => {
            const id = `${idPrefix}-${provider}`;
            return (
              <li key={provider} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <label htmlFor={id} className="min-w-0 cursor-pointer">
                  <span className="block text-sm font-medium">
                    {SSO_PROVIDER_META[provider].label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {SSO_PROVIDER_META[provider].description}
                  </span>
                </label>
                <Switch
                  id={id}
                  checked={providers.includes(provider)}
                  onCheckedChange={(on) => toggle(provider, on)}
                  disabled={sso.field.disabled}
                />
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          The identity provider itself is connected in the Integrations Hub; this only controls
          which buttons appear.
        </p>
      </div>
    </div>
  );
}
