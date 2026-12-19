import { Bell, Building2, Maximize, Minimize, Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useFullscreen } from '@/hooks/ui/useFullscreen';
import { useResolvedTheme } from '@/hooks/ui/useResolvedTheme';
import { useT } from '@/i18n/useTranslate';
import { CelebrationsInbox } from '@/roles/common/celebrations/CelebrationsInbox';
import { useCelebrationNoticeCount } from '@/roles/common/celebrations/useCelebrations';
import { primaryRoleName } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

import { IS_MAC, modKey } from './shortcuts';

const ICON_BUTTON_CLASSES = 'size-9 text-muted-foreground';

export function NotificationsButton() {
  const t = useT();
  const todayCount = useCelebrationNoticeCount();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(ICON_BUTTON_CLASSES, 'relative')}
          aria-label={todayCount ? `${todayCount} celebrations today` : t('Notifications')}
        >
          <Bell />
          {todayCount > 0 ? (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" aria-hidden />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="mb-2 text-sm font-semibold">{t('Celebrations')}</p>
        <CelebrationsInbox />
      </PopoverContent>
    </Popover>
  );
}

/** Toggles browser full screen; Ctrl/⌘ S is bound by the app shell (useFullscreenShortcut). */
export function FullscreenToggle() {
  const { active, supported, toggle } = useFullscreen();
  const t = useT();

  if (!supported) return null;
  const label = active ? 'Exit full screen' : 'Full screen';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(ICON_BUTTON_CLASSES, 'hidden sm:inline-flex')}
          aria-label={label}
          aria-keyshortcuts={IS_MAC ? 'Meta+S' : 'Control+S'}
          onClick={toggle}
        >
          {active ? <Minimize /> : <Maximize />}
        </Button>
      </TooltipTrigger>
      <TooltipContent className="flex items-center gap-2.5">
        {t(label)}
        <kbd className="rounded border border-background/25 bg-background/15 px-1.5 py-0.5 font-sans text-[11px] font-medium">
          {modKey('S')}
        </kbd>
      </TooltipContent>
    </Tooltip>
  );
}

export function ThemeToggle() {
  const resolved = useResolvedTheme();
  const setThemeMode = useUiStore((state) => state.setThemeMode);
  const t = useT();
  const next = resolved === 'dark' ? 'light' : 'dark';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={ICON_BUTTON_CLASSES}
          aria-label={`Switch to ${next} theme`}
          onClick={() => setThemeMode(next)}
        >
          {resolved === 'dark' ? <Sun /> : <Moon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t(`Switch to ${next} theme`)}</TooltipContent>
    </Tooltip>
  );
}

/** Opens the Personalise panel (look templates, accent colour, text size, etc.). */
export function PersonaliseButton() {
  const setPersonaliseOpen = useUiStore((state) => state.setPersonaliseOpen);
  const t = useT();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={ICON_BUTTON_CLASSES}
          aria-label={t('Personalise')}
          onClick={() => setPersonaliseOpen(true)}
        >
          <Palette className="size-4" aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t('Personalise')}</TooltipContent>
    </Tooltip>
  );
}

/** The role workspace the user is in, e.g. "HR Admin". */
export function WorkspaceChip() {
  const roleName = usePermissionStore((state) => primaryRoleName(state.roles));
  const t = useT();
  if (!roleName) return null;

  return (
    <div className="hidden h-10 items-center gap-2 rounded-lg border bg-card px-2 pr-3 text-sm shadow-xs md:flex">
      <span className="flex size-6 items-center justify-center rounded-md bg-brand-gradient text-primary-foreground">
        <Building2 className="size-3.5" aria-hidden />
      </span>
      <span className="text-muted-foreground">{t('Workspace:')}</span>
      <span className="font-semibold">{t(roleName)}</span>
    </div>
  );
}
