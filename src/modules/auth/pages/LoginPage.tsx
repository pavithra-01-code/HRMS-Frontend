import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FormProvider } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { PasswordField } from '@/components/forms/PasswordField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { env } from '@/config/environment';
import { RETURN_TO_PARAM, ROUTES } from '@/constants/route.constants';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { sessionService } from '@/services/auth/session.service';
import { useClientConfig } from '@/stores/client/client.store';
import type { AuthorizedEntity } from '@/types/auth/auth.types';
import { getSafeReturnPath } from '@/utils/security/safeUrl';

import { DemoAccounts } from '../components/DemoAccounts';
import { useLogin } from '../hooks/useLogin';
import { loginSchema } from '../schemas/auth.schema';

const REMEMBERED_EMAIL_KEY = 'hrms.remember-email';

function readRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeRememberedEmail(email: string, remember: boolean) {
  try {
    if (remember && email) localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    else localStorage.removeItem(REMEMBERED_EMAIL_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

export default function LoginPage() {
  usePageTitle('Sign in');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { branding } = useClientConfig();
  const login = useLogin();
  const remembered = readRememberedEmail();
  const [rememberMe, setRememberMe] = useState(Boolean(remembered));
  const [selectionToken, setSelectionToken] = useState<string | null>(null);
  const [availableEntities, setAvailableEntities] = useState<AuthorizedEntity[]>([]);
  const [selecting, setSelecting] = useState(false);
  const form = useZodForm(loginSchema, {
    defaultValues: { email: remembered, password: '' },
  });

  useEffect(() => {
    if (remembered) form.setValue('email', remembered);
  }, [form, remembered]);

  const finishLogin = (email: string) => {
    writeRememberedEmail(email, rememberMe);
    navigate(getSafeReturnPath(searchParams.get(RETURN_TO_PARAM), ROUTES.root), { replace: true });
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      const payload = await login.mutateAsync(values);
      if (payload.requiresEntitySelection) {
        setSelectionToken(payload.selectionToken ?? null);
        setAvailableEntities(payload.availableEntities ?? payload.user.availableEntities ?? []);
        return;
      }
      finishLogin(values.email);
    } catch {
      return;
    }
  });

  const chooseEntity = async (entity: AuthorizedEntity) => {
    if (!selectionToken || selecting) return;
    setSelecting(true);
    try {
      await sessionService.selectEntity({
        selectionToken,
        companyId: entity.companyId,
        legalEntityId: entity.legalEntityId,
      });
      finishLogin(form.getValues('email'));
    } finally {
      setSelecting(false);
    }
  };

  if (selectionToken && availableEntities.length > 0) {
    return (
      <div className="space-y-6 tracking-normal">
        <div className="space-y-1.5 text-center">
          <h1 className="text-[1.65rem] leading-tight font-semibold tracking-tight">
            Choose entity
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Your account has access to more than one legal entity. Select where to continue.
          </p>
        </div>
        <div className="space-y-2">
          {availableEntities.map((entity) => (
            <Button
              key={`${entity.companyId}:${entity.legalEntityId ?? 'default'}`}
              type="button"
              variant="outline"
              className="h-auto w-full justify-start px-4 py-3 text-left"
              disabled={selecting}
              onClick={() => void chooseEntity(entity)}
            >
              <span className="min-w-0">
                <span className="block font-semibold">
                  {entity.legalEntityName || entity.companyName}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {entity.companyName}
                  {entity.countryCode ? ` · ${entity.countryCode}` : ''}
                </span>
              </span>
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 tracking-normal">
        <div className="space-y-1.5 text-center">
          <h1 className="text-[1.65rem] leading-tight font-semibold tracking-tight">
            {branding.productName}
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Sign in to access your HR workspace
          </p>
        </div>

        <FormProvider {...form}>
          <form onSubmit={submit} noValidate className="space-y-4 [&_input]:h-11">
            <TextField
              name="email"
              type="email"
              label="Email ID"
              placeholder="Enter your email ID"
              autoComplete="username"
              required
            />
            <PasswordField
              name="password"
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Checkbox
                  checked={rememberMe}
                  onCheckedChange={(value) => setRememberMe(value === true)}
                  aria-label="Remember me"
                />
                Remember me
              </label>
              <Link
                to={ROUTES.forgotPassword}
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            {env.VITE_API_MOCKING ? (
              <DemoAccounts
                onSelect={({ email, password }) => {
                  form.setValue('email', email, { shouldValidate: true });
                  form.setValue('password', password, { shouldValidate: true });
                }}
              />
            ) : null}
            <Button type="submit" className="h-11 w-full text-sm font-semibold" disabled={login.isPending}>
              {login.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {login.isPending ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>
        </FormProvider>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          Having trouble? Contact support at{' '}
          <a
            href="mailto:hrmsupport@aetramgroup.com"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            hrmsupport@aetramgroup.com
          </a>
        </p>
      </div>
    </>
  );
}
