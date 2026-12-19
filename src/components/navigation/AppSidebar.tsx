import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';

import { BrandLogo } from '@/components/common/BrandLogo';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { useT } from '@/i18n/useTranslate';

import type { NavLinkItem, RoleNavigation } from './navigation.types';
import { SidebarToggle } from './SidebarToggle';

const HOME_SECTION_LABEL = 'Main menu';

interface AppSidebarProps {
  navigation: RoleNavigation;
  /** Below the logo, e.g. the company card. */
  header?: ReactNode;
  /** Extra sections after the navigation. */
  sections?: ReactNode;
  footer?: ReactNode;
}

function matches(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

function collectPaths(items: NavLinkItem[]): string[] {
  return items.flatMap((item) => [
    ...(item.path ? [item.path] : []),
    ...(item.children ? collectPaths(item.children) : []),
  ]);
}

/** Most specific item path for the URL, so /employees/import doesn't also light up /employees. */
function activePathFor(pathname: string, { home, groups }: RoleNavigation) {
  const paths = [...(home?.path ? [home.path] : []), ...groups.flatMap((group) => collectPaths(group.items))];
  return paths
    .filter((path) => matches(pathname, path))
    .reduce<string | undefined>(
      (best, path) => (best && best.length >= path.length ? best : path),
      undefined,
    );
}

/** Sidebar row for a module: one link. Gold when this leaf OR any nested leaf matches. */
function LeafNavItem({ item, activePath }: { item: NavLinkItem; activePath?: string }) {
  const t = useT();
  const Icon = item.icon;
  const label = t(item.label);
  if (!item.path) return null;
  const descendantActive = Boolean(activePath) && collectPaths(item.children ?? []).includes(activePath!);
  const active = Boolean(activePath) && (item.path === activePath || descendantActive);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={label}
        className="relative isolate h-9 gap-2.5 px-2.5 text-muted-foreground data-[active=true]:bg-transparent data-[active=true]:text-primary [&>svg]:size-[17px] [&>svg]:text-[#161616] [&>svg]:transition-transform [&>svg]:duration-200 hover:[&>svg]:translate-x-0.5 data-[active=true]:[&>svg]:text-primary dark:[&>svg]:text-foreground dark:data-[active=true]:[&>svg]:text-primary"
      >
        <NavLink to={item.path}>
          {active && (
            <motion.span
              layoutId="sidebar-active-item"
              className="absolute inset-0 -z-10 rounded-md bg-primary/12"
              transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              aria-hidden
            />
          )}
          {Icon && <Icon aria-hidden />}
          <span>{label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavItem({ item, activePath }: { item: NavLinkItem; activePath?: string }) {
  return <LeafNavItem item={item} activePath={activePath} />;
}

export function SidebarSectionLabel({ children }: { children: ReactNode }) {
  const t = useT();
  return (
    <SidebarGroupLabel className="h-7 px-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
      {typeof children === 'string' ? t(children) : children}
    </SidebarGroupLabel>
  );
}

/** Presentational: renders the role navigation it is given (built by useNavigation). */
export function AppSidebar({ navigation, header, sections, footer }: AppSidebarProps) {
  const { pathname } = useLocation();
  const { home, groups } = navigation;
  const activePath = activePathFor(pathname, navigation);
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-4 px-4 pt-5 pb-3 group-data-[collapsible=icon]:px-2">
        <div className="flex h-8 items-center justify-between gap-2">
          <BrandLogo className="h-7 min-w-0 object-contain object-left group-data-[collapsible=icon]:hidden" />
          <BrandLogo variant="mark" className="hidden group-data-[collapsible=icon]:block" />
          <SidebarToggle className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
        </div>
        {header && <div className="group-data-[collapsible=icon]:hidden">{header}</div>}
      </SidebarHeader>
      <SidebarContent
        role="navigation"
        aria-label="Main"
        className="[scrollbar-width:none] gap-1 overflow-x-hidden overflow-y-auto overscroll-contain px-1 group-data-[collapsible=icon]:overflow-y-auto [&::-webkit-scrollbar]:hidden"
      >
        {home && (
          <SidebarGroup className="px-2 py-1.5">
            <SidebarSectionLabel>{HOME_SECTION_LABEL}</SidebarSectionLabel>
            <SidebarMenu className="gap-1">
              <NavItem item={home} activePath={activePath} />
            </SidebarMenu>
          </SidebarGroup>
        )}
        {groups.map((group) => (
          <SidebarGroup key={group.key} className="px-2 py-1.5">
            <SidebarSectionLabel>{group.label}</SidebarSectionLabel>
            <SidebarMenu className="gap-1">
              {group.items.map((item) => (
                <NavItem key={item.key} item={item} activePath={activePath} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
        {sections}
      </SidebarContent>
      {footer && <SidebarFooter className="gap-3 p-3">{footer}</SidebarFooter>}
      <SidebarRail />
    </Sidebar>
  );
}
