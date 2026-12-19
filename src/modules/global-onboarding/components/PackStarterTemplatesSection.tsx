import { Sparkles } from 'lucide-react';

import type { GobStarterTemplate } from '../types/globalOnboarding.types';
import { CountryFlagIcon } from './PackStatusBadge';

interface PackStarterTemplatesSectionProps {
  templates: GobStarterTemplate[];
  isLoading: boolean;
  canConfigure: boolean;
  onUseTemplate: (template: GobStarterTemplate) => void;
}

export function PackStarterTemplatesSection({
  templates,
  isLoading,
  canConfigure,
  onUseTemplate,
}: PackStarterTemplatesSectionProps) {
  return (
    <section className="gob-panel rounded-xl px-4 py-3.5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        {/* Left Section Label matching Screenshot */}
        <div className="shrink-0 xl:w-[220px]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="size-4 text-[var(--gob-gold)]" />
            <h2 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Starter Templates
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--gob-text-secondary)]">
            Get started quickly with pre-configured, editable onboarding packs.
          </p>
        </div>

        {/* 3 Compact Horizontal Template Cards */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 md:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
                />
              ))
            : templates.map((tpl) => (
                <div
                  key={tpl.templateCode}
                  className="gob-card flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 hover:border-[var(--gob-gold-soft-border)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CountryFlagIcon countryCode={tpl.countryCode} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--gob-gold-light)]">
                        {tpl.name}
                      </p>
                      <p className="truncate text-[10px] text-[var(--gob-text-secondary)]">
                        {tpl.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canConfigure}
                    onClick={() => onUseTemplate(tpl)}
                    className="gob-btn-outline-gold inline-flex h-7 shrink-0 items-center rounded-lg px-2.5 text-[11px] font-medium disabled:opacity-40"
                  >
                    Use Template
                  </button>
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
