import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Users,
} from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/utils/cn';

import type { ReferralApplicationStart } from '../api/referralApplication.api';

function passwordChecks(password: string) {
  return {
    minLength: password.length >= 8,
    complexity:
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /\d/.test(password) &&
      /[^A-Za-z0-9]/.test(password),
  };
}

export function CreateAccountCard({
  start,
  signInMode,
  alreadySignedIn = false,
  password,
  confirm,
  busy,
  onPassword,
  onConfirm,
  onToggle,
  onBack,
  onSubmit,
  onResume,
}: {
  start: ReferralApplicationStart;
  signInMode: boolean;
  alreadySignedIn?: boolean;
  password: string;
  confirm: string;
  busy: boolean;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
  onToggle: () => void;
  onBack: () => void;
  onSubmit: () => void;
  onResume?: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const checks = passwordChecks(password);
  const passwordsMatch = confirm.length > 0 && password === confirm;
  const mismatch = !signInMode && confirm.length > 0 && password !== confirm;
  const canSubmit = alreadySignedIn
    ? true
    : signInMode
      ? password.length > 0
      : checks.minLength && checks.complexity && passwordsMatch;

  return (
    <form
      className="overflow-hidden rounded-2xl border border-[#223047] bg-[#0d1526] shadow-[0_10px_32px_rgba(0,0,0,0.3)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        if (alreadySignedIn && onResume) {
          onResume();
          return;
        }
        if (canSubmit) onSubmit();
      }}
    >
      {/* Card Header */}
      <div className="px-5 pt-6 pb-5 sm:px-7">
        <div className="flex items-center gap-2.5">
          <Users className="size-5 shrink-0 text-[#f2c138]" aria-hidden />
          <h2 className="text-[20px] font-bold tracking-tight text-white">
            {signInMode ? 'Sign in to your account' : 'Create your account'}
          </h2>
        </div>
        <p className="mt-1.5 text-[14px] text-[#a8b5ca]">
          This account is only for your application. It is not an employee login.
        </p>
      </div>

      {/* Card Body */}
      <div className="px-5 pb-6 sm:px-7">
        {/* Form */}
        <div className="max-w-xl space-y-4">
          {/* Email */}
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[155px_1fr] sm:gap-4">
            <label
              htmlFor="referral-email"
              className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#e2e8f2]"
            >
              <Mail className="size-4 shrink-0 text-[#9aa8bd]" aria-hidden />
              <span>
                Email <span className="text-red-400">*</span>
              </span>
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8b98ad]"
                aria-hidden
              />
              <input
                id="referral-email"
                type="email"
                value={start.candidateEmail}
                readOnly
                aria-readonly="true"
                className="h-11 w-full rounded-lg border border-[#2a394a] bg-[#0b1623] pr-3.5 pl-10 text-sm text-[#d5deea] outline-none"
              />
            </div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[155px_1fr] sm:gap-4">
            <label
              htmlFor="referral-password"
              className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#e2e8f2]"
            >
              <Lock className="size-4 shrink-0 text-[#9aa8bd]" aria-hidden />
              <span>
                Password <span className="text-red-400">*</span>
              </span>
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8b98ad]"
                aria-hidden
              />
              <input
                id="referral-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={signInMode ? 'current-password' : 'new-password'}
                value={password}
                required={!alreadySignedIn}
                placeholder={alreadySignedIn ? 'Already signed in' : signInMode ? 'Enter your password' : 'Create a password'}
                onChange={(event) => onPassword(event.target.value)}
                className="h-11 w-full rounded-lg border border-[#2a394a] bg-[#0b1623] pr-11 pl-10 text-sm text-white outline-none placeholder:text-[#667691] focus:border-[#eab838]/75"
              />
              <button
                type="button"
                className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8b98ad] transition hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          {signInMode ? null : (
            <>
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[155px_1fr] sm:gap-4">
                <label
                  htmlFor="referral-confirm-password"
                  className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#e2e8f2]"
                >
                  <Lock className="size-4 shrink-0 text-[#9aa8bd]" aria-hidden />
                  <span>
                    Confirm Password <span className="text-red-400">*</span>
                  </span>
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8b98ad]"
                    aria-hidden
                  />
                  <input
                    id="referral-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirm}
                    required
                    placeholder="Re-enter your password"
                    aria-invalid={mismatch || undefined}
                    onChange={(event) => onConfirm(event.target.value)}
                    className={cn(
                      'h-11 w-full rounded-lg border bg-[#0b1623] pr-11 pl-10 text-sm text-white outline-none placeholder:text-[#667691]',
                      mismatch
                        ? 'border-red-500/75 focus:border-red-400'
                        : 'border-[#2a394a] focus:border-[#eab838]/75',
                    )}
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8b98ad] transition hover:text-white"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirm((value) => !value)}
                  >
                    {showConfirm ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                </div>
              </div>

              {mismatch ? (
                <p className="text-xs text-red-400 sm:pl-[171px]">
                  Passwords do not match.
                </p>
              ) : null}

              {/* Password Rules */}
              <ul className="space-y-2 pt-1 text-[12.5px]">
                <RequirementItem satisfied={checks.minLength} label="At least 8 characters" />
                <RequirementItem
                  satisfied={checks.complexity}
                  label="One uppercase letter, one lowercase letter, one number, and one special character"
                />
              </ul>
            </>
          )}

          <p className="pt-1 text-[13px] text-[#a8b5ca]">
            {signInMode ? 'Need an account? ' : 'Already have an account? '}
            <button
              type="button"
              className="font-medium text-[#4da3ff] underline underline-offset-2 hover:text-[#78bbff]"
              onClick={onToggle}
            >
              {signInMode ? 'Create one' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1d2a40] bg-[#0b1220]/70 px-5 py-4 sm:px-7">
        <button
          type="button"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-[#32435e] bg-[#11192b] px-5 text-sm font-medium text-[#e2e8f2] transition hover:bg-[#19243b] hover:text-white"
          onClick={onBack}
        >
          Back
        </button>
        <button
          type="submit"
          disabled={busy || !canSubmit}
          className="inline-flex h-10 min-w-[205px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-6 text-sm font-semibold text-[#11151e] shadow-[0_4px_18px_rgba(236,193,60,0.25)] transition hover:brightness-105 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>
            {busy
              ? 'Please wait…'
              : alreadySignedIn
                ? 'Continue to Resume'
                : signInMode
                  ? 'Sign In & Continue'
                  : 'Create Account & Continue'}
          </span>
          <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
        </button>
      </div>
    </form>
  );
}

function RequirementItem({ satisfied, label }: { satisfied: boolean; label: string }) {
  return (
    <li className={cn('flex items-center gap-2', satisfied ? 'text-[#d5deea]' : 'text-[#8b98ad]')}>
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full transition',
          satisfied
            ? 'bg-[#22c55e] text-[#05140b]'
            : 'border border-[#3a4962] bg-[#162033] text-[#667691]',
        )}
        aria-hidden
      >
        <Check className="size-2.5 stroke-[3]" />
      </span>
      <span>{label}</span>
    </li>
  );
}
