import { Loader2, MailCheck } from 'lucide-react';
import { FormProvider } from 'react-hook-form';
import { Link } from 'react-router';

import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/route.constants';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { useForgotPassword } from '../hooks/useForgotPassword';
import { forgotPasswordSchema } from '../schemas/auth.schema';

function BackToSignIn() {
  return (
    <p className="text-sm text-muted-foreground">
      Remember your password?{' '}
      <Link to={ROUTES.login} className="font-medium text-primary underline-offset-4 hover:underline">
        Login
      </Link>
    </p>
  );
}

export default function ForgotPasswordPage() {
  usePageTitle('Reset password');
  const requestReset = useForgotPassword();
  const form = useZodForm(forgotPasswordSchema, { defaultValues: { email: '' } });

  if (requestReset.isSuccess) {
    return (
      <div className="space-y-4">
        <MailCheck className="size-10 text-primary" aria-hidden />
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Check your inbox</h1>
        <p className="text-sm text-muted-foreground">
          If an account exists for <strong>{requestReset.variables}</strong>, you will receive a
          link to reset your password.
        </p>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight">Reset Password</h1>
        <p className="text-sm text-muted-foreground">
          Enter your registered email to receive a password reset link.
        </p>
      </div>
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(({ email }) => requestReset.mutate(email))}
          noValidate
          className="space-y-5 [&_input]:h-11"
        >
          <TextField
            name="email"
            type="email"
            label="Email ID"
            placeholder="Enter your email ID"
            autoComplete="username"
            required
          />
          <Button type="submit" className="h-11 w-full text-sm" disabled={requestReset.isPending}>
            {requestReset.isPending && <Loader2 className="animate-spin" aria-hidden />}
            Send Reset Link
          </Button>
        </form>
      </FormProvider>
      <BackToSignIn />
    </div>
  );
}
