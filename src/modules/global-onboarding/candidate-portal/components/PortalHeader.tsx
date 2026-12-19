import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  Globe,
  Headphones,
  HelpCircle,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

import type { GobPortalSession } from '../../types/runtime.types';

interface PortalHeaderProps {
  session: GobPortalSession;
  avatarUrl?: string | null;
  onExitSession: () => void;
  /** Landing matches mockup chrome; workspace keeps fuller controls. */
  variant?: 'landing' | 'workspace';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function brandLabel(companyName?: string | null): string {
  const raw = companyName?.trim();
  if (!raw) return 'AETRAM';
  const first = raw.split(/\s+/)[0];
  return (first || 'AETRAM').toUpperCase();
}

export function PortalHeader({
  session,
  avatarUrl,
  onExitSession,
  variant = 'workspace',
}: PortalHeaderProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'notifications' | 'help' | 'support' | 'profile'>(
    'none',
  );
  const [lang, setLang] = useState('EN');
  const isLanding = variant === 'landing';

  const correctionCount = session.statusBreakdown?.correctionRequired ?? 0;
  const unreadCount = correctionCount + (session.recentUpdates?.length > 0 ? 1 : 0);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--gob-border)] bg-[var(--gob-bg-primary)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border-gold)] bg-gradient-to-br from-[#d4af37]/30 via-[#b89225]/20 to-transparent shadow-sm">
              <Sparkles className="size-4 text-[var(--gob-gold-light)]" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold tracking-wide text-[var(--gob-gold)]">
                {brandLabel(session.companyName)}
              </span>
              <span className="text-sm font-semibold tracking-wide text-[var(--gob-gold)]">HRMS</span>
            </div>
          </div>

          <span className="hidden h-5 w-px bg-[var(--gob-border)] sm:inline-block" />

          <span className="hidden truncate text-sm font-medium text-[var(--gob-text-primary)] sm:inline">
            Candidate Onboarding Portal
          </span>
        </div>

        {/* Right Controls */}
        <div className="relative flex items-center gap-1.5 sm:gap-2">
          {!isLanding ? (
            <>
              <div className="relative hidden sm:block">
                <label className="sr-only" htmlFor="gob-portal-lang">
                  Portal Language
                </label>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-2 py-1 text-xs text-[var(--gob-text-secondary)]">
                  <Globe className="size-3.5 text-[var(--gob-gold)]" />
                  <select
                    id="gob-portal-lang"
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    className="bg-transparent text-xs font-medium text-[var(--gob-text-primary)] focus:outline-none"
                  >
                    <option value="EN" className="bg-[var(--gob-bg-secondary)]">
                      EN
                    </option>
                    <option value="AR" className="bg-[var(--gob-bg-secondary)]">
                      AR
                    </option>
                    <option value="HI" className="bg-[var(--gob-bg-secondary)]">
                      HI
                    </option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                aria-label="Onboarding notifications"
                onClick={() =>
                  setOpenMenu((m) => (m === 'notifications' ? 'none' : 'notifications'))
                }
                className="relative flex size-8 items-center justify-center rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-gold-light)]"
              >
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex size-2.5 rounded-full bg-[var(--gob-gold)] ring-2 ring-[#0b0b0c]" />
                )}
              </button>
            </>
          ) : null}

          <button
            type="button"
            aria-label="Onboarding help"
            onClick={() => setOpenMenu((m) => (m === 'help' ? 'none' : 'help'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-gold-light)] ${
              isLanding ? 'h-8 px-2.5 text-xs font-medium' : 'size-8 justify-center'
            }`}
          >
            <HelpCircle className="size-4" />
            {isLanding ? <span>Help</span> : null}
          </button>

          {isLanding ? (
            <button
              type="button"
              aria-label="Contact support"
              onClick={() => setOpenMenu((m) => (m === 'support' ? 'none' : 'support'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-2.5 text-xs font-medium text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-gold-light)]"
            >
              <Headphones className="size-4" />
              <span>Support</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'profile' ? 'none' : 'profile'))}
            className={`flex items-center gap-2 border border-[var(--gob-border)] bg-[var(--gob-bg-card)] transition hover:border-[var(--gob-border-gold)] ${
              isLanding ? 'rounded-full p-0.5' : 'rounded-full py-1 pr-2.5 pl-1'
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={session.candidateName}
                className="size-7 rounded-full border border-[var(--gob-border-gold)] object-cover"
              />
            ) : (
              <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-[#d4af37] to-[#9b7a1a] text-[11px] font-bold text-[#0b0b0c]">
                {getInitials(session.candidateName)}
              </span>
            )}
            {!isLanding ? (
              <>
                <span className="hidden max-w-[130px] truncate text-xs font-medium text-[var(--gob-text-primary)] sm:inline">
                  {session.candidateName}
                </span>
                <ChevronDown className="size-3.5 text-[var(--gob-text-muted)]" />
              </>
            ) : (
              <ChevronDown className="mr-1.5 hidden size-3.5 text-[var(--gob-text-muted)] sm:inline" />
            )}
          </button>

          {/* Popovers */}
          {openMenu === 'notifications' && (
            <div className="absolute top-11 right-0 z-40 w-80 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-3.5 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
                  Notifications & Updates
                </p>
                {correctionCount > 0 && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                    {correctionCount} Correction{correctionCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {session.recentUpdates.length === 0 ? (
                <p className="py-3 text-center text-xs text-[var(--gob-text-muted)]">
                  No updates yet. Start your first onboarding stage below.
                </p>
              ) : (
                <div className="max-h-60 space-y-2 overflow-y-auto">
                  {session.recentUpdates.map((u, idx) => (
                    <div
                      key={`${u.timestampUtc}-${idx}`}
                      className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 text-xs"
                    >
                      <p className="font-medium text-[var(--gob-text-primary)]">{u.stageName}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
                        {u.title}
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--gob-text-muted)]">
                        {new Date(u.timestampUtc).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(openMenu === 'help' || openMenu === 'support') && (
            <div className="absolute top-11 right-0 z-40 w-80 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-4 shadow-2xl">
              <div className="flex items-center gap-2 text-[var(--gob-gold-light)]">
                {openMenu === 'support' ? (
                  <Headphones className="size-4" />
                ) : (
                  <ShieldCheck className="size-4" />
                )}
                <p className="text-xs font-semibold">
                  {openMenu === 'support' ? 'Contact Support' : 'Candidate Portal Support'}
                </p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--gob-text-secondary)]">
                Your progress is automatically saved securely to the server. You can close this page
                and resume anytime using your private onboarding link.
              </p>
              <div className="mt-3 space-y-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 text-[11px] text-[var(--gob-text-muted)]">
                <p>
                  <strong className="text-[var(--gob-text-secondary)]">Pack:</strong>{' '}
                  {session.packName} (v{session.packVersionNumber}.0)
                </p>
                {session.invitationExpiresAtUtc && (
                  <p>
                    <strong className="text-[var(--gob-text-secondary)]">Link valid until:</strong>{' '}
                    {new Date(session.invitationExpiresAtUtc).toLocaleDateString()}
                  </p>
                )}
                <p>Need assistance? Contact your HR onboarding coordinator directly.</p>
              </div>
            </div>
          )}

          {openMenu === 'profile' && (
            <div className="absolute top-11 right-0 z-40 w-64 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-3.5 shadow-2xl">
              <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                {session.candidateName}
              </p>
              <p className="truncate text-[11px] text-[var(--gob-text-muted)]">
                {session.candidateEmail}
              </p>
              <div className="my-2.5 h-px bg-[var(--gob-border)]" />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu('none');
                  onExitSession();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
              >
                <LogOut className="size-3.5" /> Save & Leave Portal
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
