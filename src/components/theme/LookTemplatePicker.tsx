import { Check } from 'lucide-react';

import { useT } from '@/i18n/useTranslate';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';
import { LOOK_TEMPLATES, type LookTemplate } from '@/utils/theme/lookTemplates';

const SWATCH: Record<LookTemplate, { canvas: string; gold: string; frost: string }> = {
  company: { canvas: '#f4f4f8', gold: '#6d3ce8', frost: '#ffffff' },
  'dark-glass-gold': { canvas: '#161822', gold: '#d4af37', frost: 'rgba(40,44,58,0.7)' },
  'gray-glass-gold': { canvas: '#4a4e58', gold: '#d4af37', frost: 'rgba(90,94,104,0.65)' },
  'black-glass-gold': { canvas: '#0a0b0d', gold: '#d4af37', frost: 'rgba(22,22,26,0.7)' },
  custom: { canvas: '#1b1d26', gold: '#c9a227', frost: 'rgba(255,255,255,0.12)' },
};

export function LookTemplatePicker({ compact = false }: { compact?: boolean }) {
  const lookTemplate = useUiStore((state) => state.lookTemplate);
  const setLookTemplate = useUiStore((state) => state.setLookTemplate);
  const t = useT();

  return (
    <div className={cn('grid gap-2', compact ? 'grid-cols-5' : 'grid-cols-1 sm:grid-cols-2')}>
      {LOOK_TEMPLATES.map((option) => {
        const selected = lookTemplate === option.value;
        const swatch = SWATCH[option.value];
        return (
          <label
            key={option.value}
            className={cn(
              'cursor-pointer rounded-xl border p-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50',
              selected ? 'border-primary bg-primary/8' : 'hover:bg-accent/40',
              compact && 'p-1.5',
            )}
          >
            <input
              type="radio"
              name="look-template"
              className="sr-only"
              checked={selected}
              onChange={() => setLookTemplate(option.value)}
            />
            <span
              className="relative flex h-14 overflow-hidden rounded-lg border"
              style={{ background: swatch.canvas }}
              aria-hidden
            >
              <span
                className="absolute inset-x-2 top-2 h-8 rounded-md border"
                style={{
                  background: swatch.frost,
                  borderColor: `${swatch.gold}66`,
                  boxShadow: `inset 0 1px 0 ${swatch.gold}33`,
                }}
              />
              <span
                className="absolute right-3 bottom-2 size-3 rounded-full"
                style={{ background: swatch.gold }}
              />
              {selected ? (
                <span className="absolute top-1.5 left-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-2.5" />
                </span>
              ) : null}
            </span>
            {compact ? (
              <span className="mt-1.5 block text-center text-[10px] leading-4 font-medium">
                {t(option.label.split(' + ')[0] ?? option.label)}
              </span>
            ) : (
              <span className="mt-2 block">
                <span className="block text-sm font-medium">{t(option.label)}</span>
                <span className="block text-xs text-muted-foreground">{t(option.hint)}</span>
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}
