import {
  ArrowRight,
  Bell,
  Briefcase,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  KeyRound,
  Layers,
  LogOut,
  MapPin,
  Search,
  UserRound,
  Users,
} from 'lucide-react';
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

import heroOfficeImg from '@/assets/images/candidate/referral-hero-office.jpg';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { IS_MAC } from '@/components/navigation/shortcuts';
import type { ReferralApplicationStart } from '../api/referralApplication.api';
import { APPLICATION_STEPS } from './ApplicationProgressStepper';

export type PortalSection = 'application' | 'profile' | 'password';

export type SearchTarget = { kind: 'job' } | { kind: 'step'; step: number };

function formatName(raw?: string | null) {
  const value = raw?.trim();
  if (!value) return 'Candidate';
  if (value === value.toLowerCase()) {
    return value.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return value;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : (parts[0]?.[1] ?? '');
  return `${first}${last}`.toUpperCase();
}

export function employmentLabel(value?: string | null) {
  if (!value) return null;
  const known: Record<string, string> = {
    FullTime: 'Full-time',
    PartTime: 'Part-time',
    Contract: 'Contract',
    Intern: 'Internship',
  };
  return known[value] ?? value.replace(/([a-z])([A-Z])/g, '$1-$2');
}

function referralSentence(job: ReferralApplicationStart) {
  const referrer = job.referrerName?.trim();
  const company = job.organizationName?.trim();
  if (referrer && company) {
    return `${referrer} from ${company} has referred you for the following role. Finish your application to be considered.`;
  }
  if (referrer) {
    return `${referrer} has referred you for the following role. Finish your application to be considered.`;
  }
  if (company) {
    return `Someone from ${company} has referred you for the following role. Finish your application to be considered.`;
  }
  return 'You have been referred for the following role. Finish your application to be considered.';
}

export function ReferralPortalChrome({
  candidateName,
  candidateEmail,
  job,
  signedIn,
  completionPercent = 0,
  status,
  onSection,
  onSignOut,
  onSearchSelect,
  children,
}: {
  candidateName?: string | null;
  candidateEmail?: string | null;
  job?: ReferralApplicationStart | null;
  signedIn: boolean;
  completionPercent?: number;
  status?: string | null;
  onSection: (section: PortalSection) => void;
  onSignOut: () => void;
  onSearchSelect: (target: SearchTarget) => void;
  children: ReactNode;
}) {
  const name = formatName(candidateName);

  function choose(id: PortalSection | 'sign-out') {
    if (id === 'sign-out') {
      onSignOut();
      return;
    }
    onSection(id);
  }

  return (
    <div className="referral-portal dark min-h-screen overflow-x-hidden bg-[#060c17]">
      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[#162133] bg-[#070d18]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <PortalSearch job={job} onSelect={onSearchSelect} />

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            <NotificationButton
              job={job}
              signedIn={signedIn}
              completionPercent={completionPercent}
              status={status}
            />
            <HelpButton />
            <ProfileMenu name={name} email={candidateEmail} onSection={choose} />
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

function PortalSearch({
  job,
  onSelect,
}: {
  job?: ReferralApplicationStart | null;
  onSelect: (target: SearchTarget) => void;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const steps = APPLICATION_STEPS.map((label, index) => ({ step: index + 1, label })).filter(
      (item) => !q || item.label.toLowerCase().includes(q),
    );
    const fields = job
      ? [job.job.title, job.job.jobCode, job.job.department, job.job.location, job.job.employmentType]
      : [];
    const jobMatch = Boolean(job) && (!q || fields.some((value) => (value ?? '').toLowerCase().includes(q)));
    return { jobMatch, steps };
  }, [job, q]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visible = open && (results.jobMatch || results.steps.length > 0 || Boolean(q));

  return (
    <div className="relative min-w-0 flex-1 max-w-[440px]">
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8b98ad]"
        aria-hidden
      />
      <input
        ref={inputRef}
        value={query}
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-label="Search jobs, roles, or keywords"
        placeholder="Search jobs, roles, or keywords..."
        className="h-10 w-full rounded-lg border border-[#1e2c42] bg-[#0c1422] pr-16 pl-10 text-sm text-white outline-none placeholder:text-[#8b98ad] focus:border-[#eab838]/75 sm:pr-20"
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false);
            inputRef.current?.blur();
          }
          if (event.key === 'Enter') {
            if (results.jobMatch) onSelect({ kind: 'job' });
            else if (results.steps[0]) onSelect({ kind: 'step', step: results.steps[0].step });
            setOpen(false);
          }
        }}
      />
      <span
        className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center gap-1 sm:inline-flex"
        aria-hidden
      >
        <kbd className="rounded border border-[#25354e] bg-[#141f31] px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-[#9aa8bd]">
          {IS_MAC ? '⌘' : 'Ctrl'}
        </kbd>
        <kbd className="rounded border border-[#25354e] bg-[#141f31] px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-[#9aa8bd]">
          K
        </kbd>
      </span>
      {visible ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-[calc(100%+6px)] z-30 max-h-72 w-full overflow-auto rounded-xl border border-[#25354e] bg-[#111a2c] p-1 shadow-xl"
        >
          {results.jobMatch && job ? (
            <li>
              <button
                type="button"
                role="option"
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/[0.06]"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect({ kind: 'job' });
                  setOpen(false);
                }}
              >
                <Briefcase className="mt-0.5 size-4 text-[#eab838]" aria-hidden />
                <span>
                  <span className="block font-medium text-white">{job.job.title}</span>
                  <span className="text-xs text-[#9aa8bd]">{job.job.jobCode}</span>
                </span>
              </button>
            </li>
          ) : null}
          {results.steps.map((item) => (
            <li key={item.step}>
              <button
                type="button"
                role="option"
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#d5deea] hover:bg-white/[0.06]"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect({ kind: 'step', step: item.step });
                  setOpen(false);
                }}
              >
                <span className="flex size-5 items-center justify-center rounded-full bg-[#1a2436] text-[10px] font-semibold text-[#eab838]">
                  {item.step}
                </span>
                {item.label}
              </button>
            </li>
          ))}
          {!results.jobMatch && results.steps.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[#9aa8bd]">No matching roles or steps.</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

function NotificationButton({
  job,
  signedIn,
  completionPercent,
  status,
}: {
  job?: ReferralApplicationStart | null;
  signedIn: boolean;
  completionPercent: number;
  status?: string | null;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-lg text-[#cdd6e3] transition hover:bg-white/[0.06] hover:text-white"
          aria-label="Notifications"
        >
          <Bell className="size-[18px]" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-[#25354e] bg-[#131e31] text-[#f4f7fb]">
        <p className="text-sm font-semibold">Notifications</p>
        {job ? (
          <div className="mt-3 space-y-1 text-sm">
            <p className="font-medium text-[#eab838]">You&apos;ve been referred</p>
            <p className="text-[#d5deea]">
              {job.referrerName?.trim() || 'An employee'} referred you for {job.job.title}.
            </p>
            <p className="text-xs text-[#9aa8bd]">
              {signedIn
                ? `${status || 'In progress'} · ${completionPercent}% complete`
                : !job.state || job.state === 'Open' || job.state === 'Valid'
                  ? 'Application not started'
                  : job.message || job.state}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#9aa8bd]">No referral is open on this page.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}

function HelpButton() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-lg text-[#cdd6e3] transition hover:bg-white/[0.06] hover:text-white"
          aria-label="Help"
        >
          <CircleHelp className="size-[18px]" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-[#25354e] bg-[#131e31] text-[#f4f7fb]">
        <p className="text-sm font-semibold">Application help</p>
        <p className="mt-2 text-sm text-[#d5deea]">
          This portal is only for the role you were referred to. Create an account or sign in, then continue the same application. A new visit does not create another application.
        </p>
        <ol className="mt-3 space-y-1 text-xs text-[#9aa8bd]">
          {APPLICATION_STEPS.map((label, index) => (
            <li key={label}>
              {index + 1}. {label}
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu({
  name,
  email,
  onSection,
}: {
  name: string;
  email?: string | null;
  onSection: (id: PortalSection | 'sign-out') => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition hover:bg-white/[0.06]"
          aria-label="Open profile menu"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#eab838] via-[#b88619] to-[#6e4f0e] text-[12px] font-bold text-[#fff8e1] ring-1 ring-[#f3ca58]/40">
            {initials(name)}
          </span>
          <span className="hidden max-w-40 truncate text-sm font-medium text-[#e6ecf5] md:inline">
            {name}
          </span>
          <ChevronDown className="size-4 text-[#9aa8bd]" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 border-[#25354e] bg-[#131e31] text-[#f4f7fb]">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-medium text-white">{name}</span>
          {email ? <span className="block truncate text-xs text-[#9aa8bd]">{email}</span> : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#25354e]" />
        <DropdownMenuItem onSelect={() => onSection('profile')}>
          <UserRound />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onSection('password')}>
          <KeyRound />
          Change Password
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-[#25354e]" />
        <DropdownMenuItem onSelect={() => onSection('sign-out')}>
          <LogOut />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ReferralHero({
  job,
  onContinue,
  onSignIn,
  notice,
}: {
  job: ReferralApplicationStart;
  onContinue?: () => void;
  onSignIn?: () => void;
  notice?: ReactNode;
}) {
  const meta = [
    { icon: FileText, label: job.job.jobCode },
    { icon: Layers, label: job.job.department },
    { icon: Clock3, label: employmentLabel(job.job.employmentType) },
    { icon: MapPin, label: job.job.location },
  ].filter((item): item is { icon: typeof FileText; label: string } => Boolean(item.label));

  return (
    <section className="relative overflow-hidden border-b border-[#162133]/70 bg-[#070d18]">
      {/* Right-side architectural dusk glass office building */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <img
          src={heroOfficeImg}
          alt=""
          className="h-full w-full object-cover object-right opacity-85 sm:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070d18] via-[#070d18]/85 via-45% to-[#070d18]/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060c17] via-transparent to-[#070d18]/25" />
      </div>

      <div className="relative z-10 px-5 pt-9 pb-10 sm:px-8 sm:pt-11 sm:pb-12 lg:px-11 lg:pt-12 lg:pb-12">
        <p className="inline-flex items-center gap-2 rounded-lg border border-[#685220]/70 bg-[#2a2212]/90 px-3.5 py-1.5 text-[13px] font-medium text-[#f2c447] shadow-sm">
          <Users className="size-4 text-[#f2c447]" aria-hidden />
          You&apos;ve been referred!
        </p>

        <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-[40px] sm:leading-[1.15]">
          Complete your application
        </h1>

        <p className="mt-3 max-w-[490px] text-[14.5px] leading-[1.6] text-[#cdd6e3] sm:text-[15px]">
          {referralSentence(job)}
        </p>

        <div className="mt-6 max-w-[540px] rounded-xl border border-[#324666]/75 bg-[#152134]/80 px-5 py-4 shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-[#614d20]/60 bg-[#322916]/90 text-[#f2c138]">
              <Briefcase className="size-5 fill-[#f2c138]/15" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold leading-tight text-white">{job.job.title}</h2>
              <ul className="mt-1.5 flex flex-wrap items-center gap-y-1 text-[13px] text-[#c4cfdf]">
                {meta.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <Fragment key={item.label}>
                      {index > 0 ? (
                        <li className="mx-2.5 text-[#5c6f8c] select-none" aria-hidden>
                          ·
                        </li>
                      ) : null}
                      <li className="inline-flex items-center gap-1.5">
                        <Icon className="size-3.5 text-[#8ea0bb]" aria-hidden />
                        <span>{item.label}</span>
                      </li>
                    </Fragment>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {notice ? <div className="mt-5 max-w-[540px]">{notice}</div> : null}

        {onContinue || onSignIn ? (
          <div className="mt-6 inline-flex flex-col items-center">
            {onContinue ? (
              <button
                type="button"
                className="inline-flex h-[46px] min-w-[235px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#f6d25a] via-[#ecc13c] to-[#dca623] px-7 text-[15px] font-semibold text-[#11151e] shadow-[0_6px_22px_rgba(236,193,60,0.28)] transition hover:brightness-105 active:brightness-95"
                onClick={onContinue}
              >
                <span>Continue Application</span>
                <ArrowRight className="size-4 stroke-[2.25]" aria-hidden />
              </button>
            ) : null}
            {onSignIn ? (
              <p className="mt-3 text-[13px] text-[#b4c0d2]">
                Already have an account?{' '}
                <button
                  type="button"
                  className="font-medium text-[#4da3ff] underline underline-offset-2 hover:text-[#78bbff]"
                  onClick={onSignIn}
                >
                  Sign in
                </button>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
