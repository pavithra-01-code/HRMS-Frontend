import { Briefcase, Building2, Calendar, MapPin } from 'lucide-react';

import type { GobPortalSession } from '../../types/runtime.types';

interface WelcomeBannerProps {
  session: GobPortalSession;
  avatarUrl?: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'To be confirmed';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function WelcomeBanner({ session, avatarUrl }: WelcomeBannerProps) {
  const metadata = [
    {
      icon: Briefcase,
      label: 'Position',
      value: session.position || 'Assigned Candidate',
    },
    {
      icon: Building2,
      label: 'Department',
      value: session.department || session.companyName || 'General',
    },
    {
      icon: MapPin,
      label: 'Location',
      value: session.workLocation || session.countryName,
    },
    {
      icon: Calendar,
      label: 'Joining Date',
      value: formatDate(session.effectiveFromDate),
    },
  ];

  return (
    <section
      aria-label="Candidate onboarding overview"
      className="relative overflow-hidden rounded-2xl border border-[var(--gob-border-gold)] bg-gradient-to-r from-[#16130d] via-[#121215] to-[#1a1408] px-5 py-4 shadow-xl"
    >
      {/* Subtle gold ambient waves matching Black & Gold theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -bottom-16 h-44 w-96 rounded-full bg-[#d4af37]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 left-12 h-28 w-72 rounded-full bg-[#d4af37]/10 blur-2xl"
      />

      <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Candidate greeting */}
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={session.candidateName}
              className="size-14 shrink-0 rounded-full border-2 border-[var(--gob-gold)] object-cover shadow-md"
            />
          ) : (
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-[var(--gob-gold)] bg-gradient-to-br from-[#d4af37]/30 to-[#0f0f11] text-base font-bold text-[var(--gob-gold-light)] shadow-md">
              {getInitials(session.candidateName)}
            </div>
          )}

          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-[var(--gob-text-primary)] sm:text-xl">
              Welcome, {session.candidateName}
            </h1>
            <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)] sm:text-sm">
              {session.position
                ? `Let's complete your onboarding for the ${session.position} role.`
                : `Let's complete your ${session.packName} onboarding journey.`}
            </p>
          </div>
        </div>

        {/* Metadata strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-6">
          {metadata.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]/80 text-[var(--gob-gold)]">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-[var(--gob-text-muted)]">
                    {item.label}
                  </p>
                  <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                    {item.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
