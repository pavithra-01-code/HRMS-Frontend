import {
  Building2,
  Check,
  ChevronDown,
  Clock3,
  IdCard,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Settings2,
  Shield,
  Sun,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { usePermission } from '@/hooks/auth/usePermission';
import { useT } from '@/i18n/useTranslate';
import { useEssDailyBoard, useEssPunch } from '@/modules/ess/hooks/useEssAttendance';
import { useLiveAttendanceTimer } from '@/modules/ess/hooks/useLiveAttendanceTimer';
import { capturePunchLocation } from '@/modules/ess/utils/capturePunchLocation';
import { PERMISSIONS } from '@/permissions/permissions';
import { primaryRoleName, profilePathFor } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';
import {
  AVAILABILITY_STATUSES,
  useUiStore,
  type AvailabilityStatus,
  type ThemeMode,
} from '@/stores/ui/ui.store';
import type { AuthUser } from '@/types/auth/auth.types';
import { cn } from '@/utils/cn';

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  available: 'Available',
  busy: 'Busy',
  away: 'Away',
};

const AVAILABILITY_DOT: Record<AvailabilityStatus, string> = {
  available: 'bg-emerald-500',
  busy: 'bg-amber-500',
  away: 'bg-slate-400',
};

interface UserMenuProps {
  user: AuthUser;
  onLogout: () => void;
  /** Kept for callers; the dock is always the top-bar avatar panel. */
  variant?: 'avatar' | 'card';
  profileHref?: string;
}

function useCanOpenAdminConsole() {
  const { can } = usePermission();
  return (
    can(PERMISSIONS.ACCESS.MANAGE_USERS) ||
    can(PERMISSIONS.ACCESS.MANAGE_ROLES) ||
    can(PERMISSIONS.ORGANIZATION.MANAGE) ||
    can(PERMISSIONS.SYSTEM.MANAGE) ||
    can(PERMISSIONS.TIME_CONFIG.MANAGE) ||
    can(PERMISSIONS.INTEGRATION.MANAGE)
  );
}

function StatusDot({ status, className }: { status: AvailabilityStatus; className?: string }) {
  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', AVAILABILITY_DOT[status], className)}
      aria-hidden
    />
  );
}

/** Compact availability picker — round status dots, Zoho-style. */
function AvailabilityPicker({
  value,
  onChange,
}: {
  value: AvailabilityStatus;
  onChange: (value: AvailabilityStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const t = useT();
  const items = useMemo(
    () =>
      AVAILABILITY_STATUSES.map((status) => ({
        value: status,
        label: AVAILABILITY_LABELS[status],
      })),
    [],
  );

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 max-w-full items-center gap-2 rounded-full border bg-background/90 px-2.5 text-xs font-medium shadow-xs transition-colors hover:bg-accent"
          aria-label={t('Availability (this device)')}
        >
          <StatusDot status={value} />
          <span className="truncate">{t(AVAILABILITY_LABELS[value])}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-44 p-1.5 shadow-lg">
        <ul className="space-y-0.5" role="listbox" aria-label={t('Availability')}>
          {items.map((item) => {
            const selected = item.value === value;
            return (
              <li key={item.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
                    selected && 'bg-primary/10 font-medium text-primary',
                  )}
                  onClick={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <StatusDot status={item.value} />
                  <span className="flex-1 truncate">{t(item.label)}</span>
                  {selected ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="px-2 pt-1.5 pb-0.5 text-[10px] text-muted-foreground">
          {t('Saved on this device only')}
        </p>
      </PopoverContent>
    </Popover>
  );
}

/** Check-in / check-out row using the shared ESS attendance board. */
function DockAttendanceRow() {
  const t = useT();
  const boardQuery = useEssDailyBoard(new Date());
  const board = boardQuery.data;
  const timer = useLiveAttendanceTimer(board);
  const punch = useEssPunch();

  const checkedIn = Boolean(board?.isCheckedIn || board?.canCheckOut);
  const canIn = Boolean(board?.canWebPunch && board?.canCheckIn);
  const canOut = Boolean(board?.canWebPunch && board?.canCheckOut);
  const showPunch = Boolean(board?.canWebPunch) && (canIn || canOut || checkedIn);

  if (boardQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Clock3 className="size-3.5 animate-pulse" aria-hidden />
        {t('Loading attendance…')}
      </div>
    );
  }

  if (!showPunch) {
    if (board?.webPunchMessage) {
      return <p className="text-[11px] leading-snug text-muted-foreground">{board.webPunchMessage}</p>;
    }
    return null;
  }

  async function onPunch(action: 'in' | 'out') {
    const location = await capturePunchLocation();
    punch.mutate({ action, payload: location });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {canIn ? (
          <Button
            type="button"
            size="sm"
            className="h-8 flex-1 gap-1.5 rounded-lg"
            disabled={punch.isPending}
            onClick={() => void onPunch('in')}
          >
            <LogIn className="size-3.5" aria-hidden />
            {t('Check in')}
          </Button>
        ) : null}
        {canOut ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 flex-1 gap-1.5 rounded-lg border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={punch.isPending}
            onClick={() => void onPunch('out')}
          >
            <LogOut className="size-3.5" aria-hidden />
            {t('Check out')}
          </Button>
        ) : null}
        {(checkedIn || canOut) && !canIn ? (
          <span className="min-w-0 flex-1 text-right font-mono text-xs font-semibold tabular-nums tracking-tight">
            {timer}{' '}
            <span className="font-sans text-[10px] font-medium text-muted-foreground">
              {t('Hours')}
            </span>
          </span>
        ) : (
          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums tracking-tight text-muted-foreground">
            {timer}
          </span>
        )}
      </div>
    </div>
  );
}

/** Top-right Profile & Account Dock — Zoho-style account panel. */
export function UserMenu({ user, onLogout, profileHref }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const t = useT();
  const themeMode = useUiStore((state) => state.themeMode);
  const setThemeMode = useUiStore((state) => state.setThemeMode);
  const availabilityStatus = useUiStore((state) => state.availabilityStatus);
  const setAvailabilityStatus = useUiStore((state) => state.setAvailabilityStatus);
  const roles = usePermissionStore((state) => state.roles);
  const roleName = usePermissionStore((state) => primaryRoleName(state.roles));
  const href = profileHref ?? profilePathFor(roles);
  const showAdmin = useCanOpenAdminConsole() || user.isSystemAdmin;

  const close = () => setOpen(false);

  const go = (path: string) => {
    close();
    navigate(path);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="size-9 rounded-full p-0" aria-label={t('Account menu')}>
          <span className="relative">
            <UserAvatar name={user.fullName} src={user.avatarUrl} />
            <StatusDot
              status={availabilityStatus}
              className="absolute right-0 bottom-0 size-2.5 ring-2 ring-background"
            />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        collisionPadding={16}
        avoidCollisions
        className="flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-0 overflow-hidden p-0 shadow-lg"
        style={{
          maxHeight:
            'min(36rem, var(--radix-popover-content-available-height, calc(100dvh - 1.5rem)))',
        }}
      >
        <div className="shrink-0 space-y-3 px-4 py-4">
          <div className="flex items-start gap-3">
            <span className="relative shrink-0">
              <UserAvatar name={user.fullName} src={user.avatarUrl} size="lg" />
              <StatusDot
                status={availabilityStatus}
                className="absolute right-0.5 bottom-0.5 size-2.5 ring-2 ring-background"
              />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="truncate text-base font-semibold leading-tight">{user.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              {user.employeeId ? (
                <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                  <IdCard className="size-3 shrink-0" aria-hidden />
                  {t('Employee ID')}: {String(user.employeeId)}
                </p>
              ) : null}
            </div>
          </div>

          {open ? <DockAttendanceRow /> : null}

          <AvailabilityPicker value={availabilityStatus} onChange={setAvailabilityStatus} />

          <Button
            type="button"
            variant="outline"
            className="h-9 w-full justify-start gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              close();
              onLogout();
            }}
          >
            <LogOut className="size-4" aria-hidden />
            {t('Sign out')}
          </Button>
        </div>

        <Separator />

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="space-y-1 px-3 py-3">
            <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs">
              <p className="flex items-center gap-1.5 font-medium">
                <Building2 className="size-3.5 text-primary" aria-hidden />
                {roleName ? t(roleName) : t('Workspace')}
              </p>
              <p className="mt-0.5 truncate text-muted-foreground">{user.companyName}</p>
            </div>

            <Button
              variant="ghost"
              className="h-9 w-full justify-start gap-2 px-2"
              onClick={() => go('/settings/account-security')}
            >
              <Shield className="size-4 text-muted-foreground" aria-hidden />
              {t('My Account')}
            </Button>
            {href ? (
              <Button
                variant="ghost"
                className="h-9 w-full justify-start gap-2 px-2"
                onClick={() => go(href)}
              >
                <UserRound className="size-4 text-muted-foreground" aria-hidden />
                {t('My HR Profile')}
              </Button>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2 px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">{t('Quick Appearance')}</p>
              <Link
                to="/settings/appearance"
                className="text-[11px] font-medium text-primary hover:underline"
                onClick={close}
              >
                {t('More')}
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl border bg-card p-1">
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent',
                    themeMode === value && 'bg-primary/12 font-semibold text-primary',
                  )}
                  aria-pressed={themeMode === value}
                  onClick={() => setThemeMode(value)}
                >
                  <Icon className="size-4" aria-hidden />
                  {t(label)}
                </button>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2 px-3 py-3">
            <Button
              className="h-auto w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-left"
              onClick={() => go('/settings')}
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/15">
                <Settings2 className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{t('Workplace Settings')}</span>
                <span className="block text-[11px] font-normal opacity-90">
                  {t('All preferences and configuration')}
                </span>
              </span>
            </Button>
            {showAdmin ? (
              <Button
                variant="outline"
                className="h-auto w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-left"
                onClick={() => go('/settings/access-control')}
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                  <Shield className="size-4 text-primary" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t('Admin Console')}</span>
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {t('Users, roles and organisation setup')}
                  </span>
                </span>
              </Button>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
