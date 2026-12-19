import { CloudUpload, RotateCcw, Send } from 'lucide-react';
import { useState } from 'react';

import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { BRAND_GRADIENT, SectionLabel, SegmentedControl } from './themeBrandingUi';

const FONTS_MAIN = [
  { name: 'Inter', tag: 'Geometric · modern' },
  { name: 'Manrope', tag: 'Rounded · friendly' },
  { name: 'Plus Jakarta Sans', tag: 'Corporate · clean' },
  { name: 'Poppins', tag: 'Geometric · bold' },
  { name: 'DM Sans', tag: 'Neutral · UI' },
  { name: 'Outfit', tag: 'Display · crisp' },
  { name: 'Sora', tag: 'Tech · minimal' },
  { name: 'Lexend', tag: 'Readable · HR docs' },
] as const;

const FONTS_LOCALE = [
  { name: 'Noto Sans Arabic', tag: 'Arabic script' },
  { name: 'Noto Sans Tamil', tag: 'Tamil script' },
] as const;

const ACCENT_PRESETS = [
  { id: 'gold', label: 'AETRAM Gold', swatch: '#D4A03C' },
  { id: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { id: 'royal', label: 'Royal Blue', swatch: '#3B82F6' },
  { id: 'plum', label: 'Plum', swatch: '#8B5CF6' },
] as const;

const COMPANY_THEMES = [
  { name: 'Aetram Group', detail: 'Uses group theme', on: true },
  { name: 'Aetram Tech FZ-LLC', detail: 'Arabic + RTL enabled', on: true },
  { name: 'Aetram UK Ltd', detail: 'Own logo · Royal Blue accent', on: false },
] as const;

const ASSETS = [
  { title: 'Logo (light & dark)', hint: 'SVG or PNG · 512 px' },
  { title: 'App icon & favicon', hint: '1024 px square' },
  { title: 'Sign-in background', hint: '1920 × 1080 · optional' },
  { title: 'Email header', hint: '600 × 120' },
] as const;

type ThemeMode = 'dark' | 'light' | 'system' | 'auto';
type RadiusKey = '4' | '8' | '12' | '16';
type Density = 'comfortable' | 'compact';
type AccentId = (typeof ACCENT_PRESETS)[number]['id'];
type FontName = (typeof FONTS_MAIN)[number]['name'] | (typeof FONTS_LOCALE)[number]['name'];

function FontPicker({
  fonts,
  selected,
  onSelect,
}: {
  fonts: readonly { name: string; tag: string }[];
  selected: string;
  onSelect: (name: FontName) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {fonts.map((font) => (
        <button
          key={font.name}
          type="button"
          onClick={() => onSelect(font.name as FontName)}
          className={cn(
            'rounded-xl border px-3 py-3 text-left transition-colors',
            selected === font.name
              ? 'border-primary bg-primary/10 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.35)]'
              : 'hover:border-primary/30',
          )}
          style={{ fontFamily: font.name.includes('Noto') ? font.name : font.name.split(' ')[0] }}
        >
          <span className="block text-sm font-semibold leading-snug">{font.name}</span>
          <span className="mt-1 block text-[11px] text-muted-foreground">{font.tag}</span>
        </button>
      ))}
    </div>
  );
}

/** SA-15 Theme and branding — reference layout for Super Admin. */
export default function ThemeAndBranding() {
  const [fontFamily, setFontFamily] = useState<FontName>('Inter');
  const [headingFont, setHeadingFont] = useState('Inter · Bold');
  const [bodyFont, setBodyFont] = useState('Inter · Regular');
  const [baseSize, setBaseSize] = useState('14');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [accent, setAccent] = useState<AccentId>('gold');
  const [customHex, setCustomHex] = useState('#D4A03C');
  const [radius, setRadius] = useState<RadiusKey>('12');
  const [density, setDensity] = useState<Density>('comfortable');
  const [highContrast, setHighContrast] = useState(false);
  const [rtl, setRtl] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [dyslexiaSpacing, setDyslexiaSpacing] = useState(false);
  const [companies, setCompanies] = useState(COMPANY_THEMES.map((item) => item.on));

  const reset = () => {
    setFontFamily('Inter');
    setHeadingFont('Inter · Bold');
    setBodyFont('Inter · Regular');
    setBaseSize('14');
    setThemeMode('dark');
    setAccent('gold');
    setCustomHex('#D4A03C');
    setRadius('12');
    setDensity('comfortable');
    setHighContrast(false);
    setRtl(true);
    setReduceMotion(true);
    setDyslexiaSpacing(false);
    setCompanies(COMPANY_THEMES.map((item) => item.on));
    notify.info('Reset to AETRAM default');
  };

  const previewDark = themeMode === 'dark' || themeMode === 'auto';

  return (
    <SuperAdminScreen
      title="Theme & branding"
      description="Make Aetram HRMS look like your company. Changes apply to web and mobile for every role after you publish."
      actions={
        <>
          <Button type="button" variant="outline" onClick={reset}>
            <RotateCcw aria-hidden />
            Reset to AETRAM default
          </Button>
          <Button type="button" onClick={() => notify.success('Theme published for all entities')}>
            <Send aria-hidden />
            Publish theme
          </Button>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] xl:items-start">
        <div className="min-w-0 space-y-5">
          <SectionCard
            title="Font family"
            description="Typography for headings and body across web and mobile."
          >
            <FontPicker fonts={FONTS_MAIN} selected={fontFamily} onSelect={setFontFamily} />
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Language-specific fonts
            </p>
            <div className="mt-2">
              <FontPicker fonts={FONTS_LOCALE} selected={fontFamily} onSelect={setFontFamily} />
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Heading font</Label>
                <Select value={headingFont} onValueChange={setHeadingFont}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Inter · Bold">Inter · Bold</SelectItem>
                    <SelectItem value="Manrope · Bold">Manrope · Bold</SelectItem>
                    <SelectItem value="Plus Jakarta Sans · Bold">Plus Jakarta Sans · Bold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Body font</Label>
                <Select value={bodyFont} onValueChange={setBodyFont}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Inter · Regular">Inter · Regular</SelectItem>
                    <SelectItem value="Manrope · Regular">Manrope · Regular</SelectItem>
                    <SelectItem value="DM Sans · Regular">DM Sans · Regular</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Base size</Label>
                <Select value={baseSize} onValueChange={setBaseSize}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="14">14 px</SelectItem>
                    <SelectItem value="15">15 px</SelectItem>
                    <SelectItem value="16">16 px</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Colours & buttons">
            <div className="space-y-5">
              <div className="space-y-2">
                <SectionLabel>Theme mode</SectionLabel>
                <SegmentedControl
                  value={themeMode}
                  onChange={setThemeMode}
                  options={[
                    { value: 'dark', label: 'Dark' },
                    { value: 'light', label: 'Light' },
                    { value: 'system', label: 'Follow system' },
                    { value: 'auto', label: 'Auto by time' },
                  ]}
                />
              </div>

              <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                <SectionLabel>
                  Primary button · {themeMode === 'dark' ? 'Dark theme' : 'Light theme'}
                </SectionLabel>
                <Button type="button" className="min-w-[10rem]" style={{ background: BRAND_GRADIENT }}>
                  Approve request
                </Button>
                <div
                  className="h-3 w-full rounded-full"
                  style={{ background: BRAND_GRADIENT }}
                  aria-hidden
                />
                <p className="font-mono text-[11px] leading-relaxed text-muted-foreground break-all">
                  {BRAND_GRADIENT}
                </p>
              </div>

              <div className="space-y-2">
                <SectionLabel>Accent preset</SectionLabel>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAccent(preset.id)}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                        accent === preset.id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'hover:border-primary/40',
                      )}
                    >
                      <span
                        className="size-3 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.swatch }}
                        aria-hidden
                      />
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full border border-dashed px-3 py-1.5 text-sm font-medium"
                    onClick={() => setAccent('gold')}
                  >
                    <span
                      className="size-3 rounded-full border"
                      style={{ backgroundColor: customHex }}
                      aria-hidden
                    />
                    Custom
                    <Input
                      value={customHex}
                      onChange={(event) => setCustomHex(event.target.value)}
                      className="h-7 w-[5.5rem] border-0 bg-transparent px-1 font-mono text-xs shadow-none focus-visible:ring-0"
                      aria-label="Custom accent hex"
                      onClick={(event) => event.stopPropagation()}
                    />
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <SectionLabel>Shape & density · Border radius</SectionLabel>
                  <SegmentedControl
                    size="sm"
                    value={radius}
                    onChange={setRadius}
                    options={[
                      { value: '4', label: 'Radius 4' },
                      { value: '8', label: 'Radius 8' },
                      { value: '12', label: 'Radius 12' },
                      { value: '16', label: 'Radius 16' },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <SectionLabel>Density</SectionLabel>
                  <SegmentedControl
                    size="sm"
                    value={density}
                    onChange={setDensity}
                    options={[
                      { value: 'comfortable', label: 'Comfortable' },
                      { value: 'compact', label: 'Compact' },
                    ]}
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Accessibility & language">
            <ul className="divide-y rounded-lg border">
              {(
                [
                  {
                    title: 'High-contrast mode',
                    detail: 'For low-vision users · WCAG AAA text contrast',
                    checked: highContrast,
                    onChange: setHighContrast,
                    id: 'high-contrast',
                  },
                  {
                    title: 'Right-to-left layout',
                    detail: 'Turns on automatically for Arabic',
                    checked: rtl,
                    onChange: setRtl,
                    id: 'rtl',
                  },
                  {
                    title: 'Reduce motion',
                    detail: 'Respects the device setting',
                    checked: reduceMotion,
                    onChange: setReduceMotion,
                    id: 'reduce-motion',
                  },
                  {
                    title: 'Dyslexia-friendly spacing',
                    detail: 'Wider letter and line spacing',
                    checked: dyslexiaSpacing,
                    onChange: setDyslexiaSpacing,
                    id: 'dyslexia',
                  },
                ] as const
              ).map((row) => (
                <li key={row.id} className="flex items-start justify-between gap-4 px-4 py-3.5 text-sm">
                  <div>
                    <p className="font-medium">{row.title}</p>
                    <p className="text-muted-foreground">{row.detail}</p>
                  </div>
                  <Switch
                    checked={row.checked}
                    onCheckedChange={row.onChange}
                    aria-label={row.title}
                  />
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        <aside className="space-y-5">
          <SectionCard title="Live preview" description={`${fontFamily} · ${themeMode} · ${density}`}>
            <div
              className={cn(
                'mx-auto w-full max-w-[15.5rem] overflow-hidden rounded-2xl border shadow-lg',
                previewDark ? 'border-zinc-700 bg-zinc-900 text-zinc-50' : 'bg-background text-foreground',
              )}
            >
              <div
                className={cn(
                  'flex items-center gap-2 border-b px-3 py-2.5',
                  previewDark ? 'border-zinc-800 bg-zinc-950/80' : 'bg-muted/40',
                )}
              >
                <UserAvatar name="System Admin" size="sm" />
                <span className="text-xs font-semibold">Aetram HRMS</span>
              </div>
              <div className="space-y-3 p-3">
                <div
                  className={cn(
                    'rounded-xl border p-3',
                    previewDark ? 'border-zinc-800 bg-zinc-950' : 'bg-card',
                  )}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
                    Present today
                  </p>
                  <p className="text-2xl font-bold tabular-nums">162</p>
                  <p className="mt-1 inline-flex rounded-full bg-success/20 px-2 py-0.5 text-[10px] font-medium text-success">
                    92% of workforce
                  </p>
                </div>
                <Button type="button" className="h-9 w-full text-xs" style={{ background: BRAND_GRADIENT }}>
                  Clock in
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    'h-9 w-full text-xs',
                    previewDark && 'border-zinc-700 bg-transparent text-zinc-50 hover:bg-zinc-800',
                  )}
                >
                  Apply leave
                </Button>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Brand assets">
            <ul className="space-y-2">
              {ASSETS.map((asset) => (
                <li key={asset.title}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg border border-dashed px-3 py-3 text-left transition-colors hover:bg-muted/40"
                    onClick={() => notify.info(`${asset.title} upload is local to this preview`)}
                  >
                    <CloudUpload className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{asset.title}</span>
                      <span className="block text-xs text-muted-foreground">{asset.hint}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Per-company themes" description="Override the group theme per entity.">
            <ul className="space-y-3">
              {COMPANY_THEMES.map((company, index) => (
                <li key={company.name} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{company.name}</p>
                    <p className="text-xs text-muted-foreground">{company.detail}</p>
                  </div>
                  <Switch
                    checked={companies[index] ?? false}
                    onCheckedChange={(checked) =>
                      setCompanies((current) =>
                        current.map((value, cell) => (cell === index ? checked : value)),
                      )
                    }
                    aria-label={company.name}
                  />
                </li>
              ))}
            </ul>
          </SectionCard>
        </aside>
      </div>
    </SuperAdminScreen>
  );
}
