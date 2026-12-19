import { Check, LayoutGrid, Monitor, Moon, RotateCcw, Sun, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/i18n/useTranslate';
import { notify } from '@/services/notification/toast.service';
import { useUiStore, type TableView, type ThemeMode } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';
import { LookTemplatePicker } from '@/components/theme/LookTemplatePicker';
import {
  ACCENT_COLORS,
  CORNER_STYLES,
  TEXT_SIZES,
  accentSwatch,
} from '@/utils/theme/personalisation';
import { GLASS_STRENGTHS, LOOK_CANVASES, isGlassLook } from '@/utils/theme/lookTemplates';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const LIST_OPTIONS: { value: TableView; label: string; icon: typeof Sun }[] = [
  { value: 'grid', label: 'Cards', icon: LayoutGrid },
  { value: 'table', label: 'Table', icon: Table2 },
];

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="mb-2.5 text-sm font-semibold">
        {title}
        {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

/** A row of radio buttons drawn as a segmented control. */
function Segmented<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: readonly { value: T; label: string; icon?: typeof Sun; sample?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border bg-card/70 p-1">
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50',
            value === option.value && 'bg-primary/12 font-semibold text-primary shadow-sm',
          )}
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.icon && <option.icon className="size-4" aria-hidden />}
          <span style={option.sample ? { fontSize: option.sample } : undefined}>
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Live sample of the current colour and corners. */
function Preview() {
  const t = useT();
  return (
    <div aria-hidden className="space-y-3 rounded-xl border bg-background p-3">
      <div className="flex items-center gap-2">
        <span className="size-7 rounded-lg bg-primary" />
        <span className="flex-1 space-y-1">
          <span className="block h-2 w-24 rounded-full bg-foreground/70" />
          <span className="block h-1.5 w-16 rounded-full bg-muted-foreground/40" />
        </span>
        <span className="rounded-md bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
          {t('Active')}
        </span>
      </div>
      <div className="flex gap-2">
        <span className="flex h-8 flex-1 items-center justify-center rounded-lg bg-primary text-xs font-medium text-primary-foreground">
          {t('Primary')}
        </span>
        <span className="flex h-8 flex-1 items-center justify-center rounded-lg border bg-card text-xs font-medium">
          {t('Secondary')}
        </span>
      </div>
      <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
        <span className="block h-full w-2/3 rounded-full bg-primary" />
      </span>
    </div>
  );
}

interface PersonalisePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Personal look and feel: theme, colour, text size, corners, list layout and motion. */
export function PersonalisePanel({ open, onOpenChange }: PersonalisePanelProps) {
  const themeMode = useUiStore((state) => state.themeMode);
  const setThemeMode = useUiStore((state) => state.setThemeMode);
  const lookTemplate = useUiStore((state) => state.lookTemplate);
  const customLook = useUiStore((state) => state.customLook);
  const setCustomLook = useUiStore((state) => state.setCustomLook);
  const accentColor = useUiStore((state) => state.accentColor);
  const setAccentColor = useUiStore((state) => state.setAccentColor);
  const textSize = useUiStore((state) => state.textSize);
  const setTextSize = useUiStore((state) => state.setTextSize);
  const cornerStyle = useUiStore((state) => state.cornerStyle);
  const setCornerStyle = useUiStore((state) => state.setCornerStyle);
  const tableView = useUiStore((state) => state.tableView);
  const setTableView = useUiStore((state) => state.setTableView);
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const reduceMotion = useUiStore((state) => state.reduceMotion);
  const setReduceMotion = useUiStore((state) => state.setReduceMotion);
  const resetPersonalisation = useUiStore((state) => state.resetPersonalisation);
  const t = useT();
  // Gold looks paint buttons and highlights with their gold, so the accent colour does not apply.
  const goldLook = isGlassLook(lookTemplate);
  const translated = <T extends { label: string }>(options: readonly T[]) =>
    options.map((option) => ({ ...option, label: t(option.label) }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle>{t('Personalise')}</SheetTitle>
          <SheetDescription>
            {t(
              'Make the app look and feel the way you like. Changes apply instantly and stay on this browser.',
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <Preview />

          <Section
            title={t('Look templates')}
            hint={t('Glass and gold skins apply to every role, including sign-in.')}
          >
            <LookTemplatePicker />
          </Section>

          {lookTemplate === 'custom' ? (
            <Section title={t('Custom look')} hint={t('Gold colour, canvas and glass strength.')}>
              <div className="space-y-3 rounded-xl border p-3">
                <div className="space-y-1.5">
                  <Label>{t('Canvas')}</Label>
                  <Segmented
                    name="look-canvas"
                    value={customLook.canvas}
                    onChange={(value) => setCustomLook({ canvas: value })}
                    options={translated(LOOK_CANVASES)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-gold">{t('Gold colour')}</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-gold"
                      type="color"
                      value={customLook.gold}
                      onChange={(event) => setCustomLook({ gold: event.target.value })}
                      className="size-10 cursor-pointer rounded-lg border bg-transparent p-1"
                    />
                    <span className="text-sm font-medium tabular-nums">{customLook.gold}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('Glass')}</Label>
                  <Segmented
                    name="look-glass"
                    value={customLook.glass}
                    onChange={(value) => setCustomLook({ glass: value })}
                    options={translated(GLASS_STRENGTHS)}
                  />
                </div>
              </div>
            </Section>
          ) : null}

          <Section title={t('Appearance')}>
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-2 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50',
                    themeMode === option.value
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'hover:bg-accent/50',
                  )}
                >
                  <input
                    type="radio"
                    name="theme-mode"
                    className="sr-only"
                    checked={themeMode === option.value}
                    onChange={() => setThemeMode(option.value)}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'flex h-12 w-full overflow-hidden rounded-lg border',
                      option.value === 'dark' && 'bg-neutral-900',
                      option.value === 'light' && 'bg-white',
                    )}
                  >
                    {option.value === 'system' ? (
                      <>
                        <span className="w-1/2 bg-white" />
                        <span className="w-1/2 bg-neutral-900" />
                      </>
                    ) : (
                      <span className="m-1.5 flex flex-1 flex-col gap-1">
                        <span
                          className={cn(
                            'h-1.5 w-2/3 rounded-full',
                            option.value === 'dark' ? 'bg-white/60' : 'bg-neutral-800/60',
                          )}
                        />
                        <span className="h-1.5 w-1/2 rounded-full bg-primary" />
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <option.icon className="size-3.5" aria-hidden />
                    {t(option.label)}
                  </span>
                </label>
              ))}
            </div>
          </Section>

          <Section
            title={t('Accent colour')}
            hint={
              goldLook
                ? t('Gold looks use their own gold. Choose the Company look to use an accent colour.')
                : t('Buttons, links, highlights and charts.')
            }
          >
            <div className={cn('flex flex-wrap gap-2.5', goldLook && 'opacity-50')}>
              {ACCENT_COLORS.map((option) => {
                const selected = accentColor === option.value;
                return (
                  <label
                    key={option.value}
                    title={t(option.label)}
                    className={cn(
                      'flex flex-col items-center gap-1 text-[11px] text-muted-foreground',
                      goldLook ? 'cursor-not-allowed' : 'cursor-pointer',
                    )}
                  >
                    <input
                      type="radio"
                      name="accent-colour"
                      className="peer sr-only"
                      aria-label={`${option.label} accent`}
                      disabled={goldLook}
                      checked={selected}
                      onChange={() => setAccentColor(option.value)}
                    />
                    <span
                      className={cn(
                        'flex size-9 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-shadow peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                        selected && 'ring-2 ring-foreground/70',
                      )}
                      style={{ backgroundColor: accentSwatch(option.value) }}
                    >
                      {selected && <Check className="size-4 text-white" aria-hidden />}
                    </span>
                    <span className={cn(selected && 'font-medium text-foreground')}>
                      {t(option.label)}
                    </span>
                  </label>
                );
              })}
            </div>
          </Section>

          <Section title={t('Text size')}>
            <Segmented
              name="text-size"
              value={textSize}
              onChange={setTextSize}
              options={TEXT_SIZES.map((option) => ({
                value: option.value,
                label: t(option.label),
                sample: option.value === 'sm' ? '12px' : option.value === 'lg' ? '15px' : undefined,
              }))}
            />
          </Section>

          <Section title={t('Corners')}>
            <Segmented
              name="corner-style"
              value={cornerStyle}
              onChange={setCornerStyle}
              options={translated(CORNER_STYLES)}
            />
          </Section>

          <Section title={t('Lists open as')} hint={t('Employee, request and record lists.')}>
            <Segmented
              name="list-view"
              value={tableView}
              onChange={setTableView}
              options={translated(LIST_OPTIONS)}
            />
          </Section>

          <Section title={t('Layout & motion')}>
            <div className="divide-y rounded-xl border">
              <div className="flex items-center justify-between gap-3 p-3">
                <Label htmlFor="personalise-sidebar" className="flex-col items-start gap-0.5">
                  <span className="text-sm font-medium">{t('Show the sidebar')}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {t('Keep the menu open on wide screens')}
                  </span>
                </Label>
                <Switch
                  id="personalise-sidebar"
                  checked={sidebarOpen}
                  onCheckedChange={setSidebarOpen}
                />
              </div>
              <div className="flex items-center justify-between gap-3 p-3">
                <Label htmlFor="personalise-motion" className="flex-col items-start gap-0.5">
                  <span className="text-sm font-medium">{t('Reduce motion')}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {t('Turn off page and menu animations')}
                  </span>
                </Label>
                <Switch
                  id="personalise-motion"
                  checked={reduceMotion}
                  onCheckedChange={setReduceMotion}
                />
              </div>
            </div>
          </Section>
        </div>

        <SheetFooter className="border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetPersonalisation();
              notify.success(t('Personalisation reset to defaults'));
            }}
          >
            <RotateCcw />
            {t('Reset to defaults')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
