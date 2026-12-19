import { CheckCircle2, Loader2 } from 'lucide-react';
import { FormProvider } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';

import { PasswordField } from '@/components/forms/PasswordField';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/route.constants';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { useResetPassword } from '../hooks/useResetPassword';
import { resetPasswordSchema } from '../schemas/auth.schema';

function BackToSignIn() {
  return (
    <p className="text-sm text-muted-foreground">
      <Link to={ROUTES.login} className="font-medium text-primary underline-offset-4 hover:underline">
        Back to login
      </Link>
    </p>
  );
}

export default function ResetPasswordPage() {
  usePageTitle('Set new password');
  const [params] = useSearchParams();
  const token = (params.get('token') ?? '').trim();
  const reset = useResetPassword();
  const form = useZodForm(resetPasswordSchema, {
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (!token) {
    return (
      <div className="space-y-4">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Invalid reset link</h1>
        <p className="text-sm text-muted-foreground">
          This password reset link is missing a token. Request a new link from the forgot password
          page.
        </p>
        <BackToSignIn />
      </div>
    );
  }

  if (reset.isSuccess) {
    return (
      <div className="space-y-4">
        <CheckCircle2 className="size-10 text-primary" aria-hidden />
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Password updated</h1>
        <p className="text-sm text-muted-foreground">
          Your password has been changed. You can sign in with your new password.
        </p>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Set new password</h1>
        <p className="text-sm text-muted-foreground">
          Choose a new password for your Aetram HRMS account. Use at least 8 characters.
        </p>
      </div>
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(({ password, confirmPassword }) =>
            reset.mutate({ token, newPassword: password, confirmPassword }),
          )}
          noValidate
          className="space-y-5 [&_input]:h-11"
        >
          <PasswordField name="password" label="New password" autoComplete="new-password" required />
          <PasswordField
            name="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            required
          />
          <Button type="submit" className="h-11 w-full text-sm" disabled={reset.isPending}>
            {reset.isPending && <Loader2 className="animate-spin" aria-hidden />}
            Update password
          </Button>
        </form>
      </FormProvider>
      <BackToSignIn />
    </div>
  );
}
