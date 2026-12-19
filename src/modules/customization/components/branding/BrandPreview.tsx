import {
  Bell,
  CalendarDays,
  ChartColumn,
  LayoutDashboard,
  Search,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/auth/useAuth';
import { getInitials } from '@/utils/format/formatName';

import {
  PREVIEW_MODE_LABELS,
  PREVIEW_MODES,
  SSO_PROVIDER_META,
  type PreviewMode,
} from '../../constants/branding.constants';
import type { BrandingSettings } from '../../types/branding.types';
import { previewStyle } from '../../utils/branding';

const NAV: Array<{ label: string; icon: LucideIcon }> = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Employees', icon: Users },
  { label: 'Leave', icon: CalendarDays },
  { label: 'Payroll', icon: Wallet },
  { label: 'Reports', icon: ChartColumn },
];

const BARS = [38, 52, 46, 64, 58, 72, 80];

function AppShellPreview({ settings, userName }: { settings: BrandingSettings; userName: string }) {
  const productName = settings.productName || 'Product name';
  const firstName = userName.split(' ')[0] ?? userName;
  return (
    <div className="flex h-72 overflow-hidden rounded-lg border bg-background text-foreground">
      <aside className="hidden w-32 shrink-0 flex-col gap-1 border-r bg-sidebar p-2 min-[400px]:flex">
        <div className="mb-2 flex items-center gap-1.5 px-1">
          <img src={settings.logoMark.url} alt="" className="size-5 shrink-0 object-contain" />
          <span className="truncate text-[11px] font-semibold">{productName}</span>
        </div>
        {NAV.map((item, index) => (
          <span
            key={item.label}
            className={
              index === 0
                ? 'flex items-center gap-1.5 rounded-md bg-sidebar-primary px-2 py-1 text-[10px] font-medium text-sidebar-primary-foreground'
                : 'flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] text-muted-foreground'
            }
          >
            <item.icon className="size-3" aria-hidden />
            {item.label}
          </span>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-9 shrink-0 items-center justify-between gap-2 border-b bg-card px-3">
          <span className="truncate text-[11px] font-medium">
            {settings.companyName || 'Company name'}
          </span>
          <span className="flex items-center gap-2 text-muted-foreground">
            <Search className="size-3" aria-hidden />
            <Bell className="size-3" aria-hidden />
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[8px] font-semibold text-primary-foreground">
              {getInitials(userName)}
            </span>
          </span>
        </header>
        <div className="min-w-0 flex-1 space-y-2.5 p-3">
          <p className="text-brand-gradient text-sm font-semibold">Good morning, {firstName}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border bg-card p-2">
              <span className="flex size-5 items-center justify-center rounded-md bg-primary/12 text-primary">
                <Users className="size-3" aria-hidden />
              </span>
              <p className="mt-1.5 text-sm font-semibold tabular-nums">1,248</p>
              <p className="text-[9px] text-muted-foreground">Headcount</p>
              <div className="mt-1.5 flex h-6 items-end gap-0.5" aria-hidden>
                {BARS.map((height, index) => (
                  <span
                    key={index}
                    className="flex-1 rounded-t-sm bg-primary"
                    style={{ height: `${height}%`, opacity: 0.35 + index * 0.1 }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-1.5 rounded-lg border bg-card p-2">
              <p className="text-[10px] font-medium">Pending approvals</p>
              <p className="text-[9px] text-muted-foreground">3 leave requests waiting</p>
              <span className="inline-flex rounded-full bg-primary/12 px-1.5 py-0.5 text-[8px] font-semibold text-primary">
                Due today
              </span>
              <div className="flex gap-1 pt-1">
                <span className="rounded-md bg-brand-gradient px-2 py-1 text-[9px] font-semibold text-primary-foreground">
                  Approve
                </span>
                <span className="rounded-md border bg-background px-2 py-1 text-[9px]">Review</span>
              </div>
            </div>
          </div>
          <div className="space-y-1 rounded-lg border bg-card p-2">
            <div className="flex justify-between text-[9px]">
              <span className="text-muted-foreground">Payroll run · October</span>
              <span className="font-semibold text-primary">72%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full w-[72%] rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginPreview({ settings }: { settings: BrandingSettings }) {
  const productName = settings.productName || 'Product name';
  const form = (
    <div className="w-full max-w-44 space-y-2 rounded-lg border bg-card p-3 shadow-sm">
      <img src={settings.logoLight.url} alt="" className="h-5 max-w-full object-contain" />
      <p className="text-[11px] font-semibold">Sign in to {productName}</p>
      <span className="block h-5 rounded-md border bg-background" />
      <span className="block h-5 rounded-md border bg-background" />
      <span className="flex h-5 items-center justify-center rounded-md bg-brand-gradient text-[9px] font-semibold text-primary-foreground">
        Sign in
      </span>
      {settings.login.ssoProviders.length > 0 && (
        <div className="space-y-1 pt-1">
          {settings.login.ssoProviders.map((provider) => (
            <span
              key={provider}
              className="flex h-5 items-center justify-center rounded-md border bg-background px-1 text-[8px]"
            >
              <span className="truncate">{SSO_PROVIDER_META[provider].description}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );

  if (settings.login.variant === 'centered') {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border bg-muted/60 p-3">
        {form}
        {settings.login.tagline && (
          <p className="max-w-48 truncate text-center text-[9px] text-muted-foreground">
            {settings.login.tagline}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="flex h-72 overflow-hidden rounded-lg border bg-background">
      <div className="flex w-[45%] flex-col justify-end gap-1 bg-brand-gradient p-3 text-primary-foreground">
        <p className="text-[8px] font-semibold tracking-wide uppercase opacity-80">
          {settings.companyName || 'Company name'}
        </p>
        <p className="text-xs leading-tight font-semibold">{productName}</p>
        {settings.login.tagline && (
          <p className="line-clamp-3 text-[9px] opacity-90">{settings.login.tagline}</p>
        )}
      </div>
      <div className="flex flex-1 items-center justify-center p-3">{form}</div>
    </div>
  );
}

/** A miniature of the app painted with the draft settings, scoped so the live theme is untouched. */
export function BrandPreview({ settings }: { settings: BrandingSettings }) {
  const { user } = useAuth();
  const [mode, setMode] = useState<PreviewMode>('APP');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live preview</CardTitle>
        <CardDescription>
          Updates as you edit. Nothing changes for users until you publish.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Tabs value={mode} onValueChange={(value) => setMode(value as PreviewMode)}>
          <TabsList className="w-full">
            {PREVIEW_MODES.map((item) => (
              <TabsTrigger key={item} value={item}>
                {PREVIEW_MODE_LABELS[item]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div
          style={previewStyle(settings)}
          aria-label={`${PREVIEW_MODE_LABELS[mode]} preview`}
          role="img"
        >
          {mode === 'APP' ? (
            <AppShellPreview settings={settings} userName={user?.fullName ?? 'Admin'} />
          ) : (
            <LoginPreview settings={settings} />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
