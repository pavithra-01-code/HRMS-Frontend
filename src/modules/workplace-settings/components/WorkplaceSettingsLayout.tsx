import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/hooks/auth/useAuth';
import { usePermission } from '@/hooks/auth/usePermission';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

import {
  WORKPLACE_SETTINGS_NAV,
  WORKPLACE_SETTINGS_ROUTES,
  type WorkplaceSettingsNavItem,
} from '../constants/workplaceSettings.constants';

function visibleItems(
  items: readonly WorkplaceSettingsNavItem[],
  canAny: (perms?: readonly string[]) => boolean,
) {
  return items.filter((item) => canAny(item.anyOf as readonly string[] | undefined));
}

/** Shell for /settings — left nav + searchable main outlet. */
export function WorkplaceSettingsLayout() {
  const { user } = useAuth();
  const { check } = usePermission();
  const location = useLocation();
  const t = useT();
  const [query, setQuery] = useState('');

  const canAny = (perms?: readonly string[]) => {
    if (!perms?.length) return true;
    return check({ anyOf: perms as never });
  };

  const personal = visibleItems(
    WORKPLACE_SETTINGS_NAV.filter((item) => item.group === 'personal'),
    canAny,
  );
  const operational = visibleItems(
    WORKPLACE_SETTINGS_NAV.filter((item) => item.group === 'operational'),
    canAny,
  );

  const crumbs = useMemo(() => {
    const match = WORKPLACE_SETTINGS_NAV.find(
      (item) =>
        item.path !== WORKPLACE_SETTINGS_ROUTES.root &&
        (location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)),
    );
    return match
      ? [
          { label: t('Workplace Settings'), to: WORKPLACE_SETTINGS_ROUTES.root },
          { label: t(match.label) },
        ]
      : [{ label: t('Workplace Settings') }];
  }, [location.pathname, t]);

  const filterNav = (items: WorkplaceSettingsNavItem[]) => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q),
    );
  };

  return (
    <div className="-m-3 flex min-h-[calc(100vh-5.5rem)] flex-col bg-muted/30 md:-m-5 md:flex-row">
      <aside className="w-full shrink-0 border-b bg-card md:w-64 md:border-r md:border-b-0 lg:w-72">
        <div className="space-y-1 border-b px-4 py-4">
          <p className="text-sm font-semibold">{t('Workplace Settings')}</p>
          <p className="truncate text-xs text-muted-foreground">
            {user?.companyName ?? t('Your organisation')}
          </p>
        </div>
        <div className="px-3 py-3">
          <label className="relative block">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Search settings…')}
              className="h-9 w-full rounded-lg border bg-background pr-3 pl-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </label>
        </div>
        <nav className="space-y-4 px-2 pb-4" aria-label={t('Settings')}>
          <NavGroup title={t('Personal')} items={filterNav(personal)} />
          {operational.length > 0 ? (
            <NavGroup title={t('Operational')} items={filterNav(operational)} />
          ) : null}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="border-b bg-card/80 px-4 py-3 backdrop-blur md:px-6">
          <nav aria-label={t('Breadcrumb')} className="flex flex-wrap items-center gap-1.5 text-xs">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 ? <span className="text-muted-foreground">/</span> : null}
                {'to' in crumb && crumb.to ? (
                  <Link to={crumb.to} className="text-muted-foreground hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>
        <div className="p-4 md:p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function NavGroup({
  title,
  items,
}: {
  title: string;
  items: WorkplaceSettingsNavItem[];
}) {
  const t = useT();
  if (items.length === 0) return null;
  return (
    <div>
      <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.path === WORKPLACE_SETTINGS_ROUTES.root}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                    isActive && 'bg-primary/10 font-semibold text-primary',
                  )
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{t(item.label)}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
