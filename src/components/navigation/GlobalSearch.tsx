import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { useT } from '@/i18n/useTranslate';

import type { RoleNavigation } from './navigation.types';
import { modKey } from './shortcuts';

const SHORTCUT_KEY = 'k';

/** Search box in the top bar; opens a palette of the screens in the user's navigation (⌘K). */
export function GlobalSearch({ navigation }: { navigation: RoleNavigation }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const t = useT();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === SHORTCUT_KEY && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    void navigate(path);
  };
  const sections = [
    ...(navigation.home ? [{ key: 'home', label: t('Home'), items: [navigation.home] }] : []),
    ...navigation.groups,
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full max-w-[336px] items-center gap-2.5 rounded-lg bg-muted/70 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
      >
        <Search className="size-4" aria-hidden />
        <span className="flex-1 truncate text-left">{t('Search screens…')}</span>
        <kbd className="hidden rounded-md border bg-card px-1.5 py-0.5 font-sans text-[11px] font-medium sm:inline-block">
          {modKey('K')}
        </kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t('Search')}
        description={t('Jump to any screen you have access to')}
      >
        <CommandInput placeholder={t('Search screens…')} />
        <CommandList>
          <CommandEmpty>{t('No matching screens.')}</CommandEmpty>
          {sections.map((section) => (
            <CommandGroup key={section.key} heading={t(section.label)}>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.key}
                    value={`${section.label} ${item.label} ${t(item.label)}`}
                    onSelect={() => {
                      if (item.path) go(item.path);
                    }}
                  >
                    {Icon && <Icon aria-hidden />}
                    {t(item.label)}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
