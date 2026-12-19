import { useQuery } from '@tanstack/react-query';
import { ChevronsUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useT } from '@/i18n/useTranslate';
import { sessionService } from '@/services/auth/session.service';
import { notify } from '@/services/notification/toast.service';
import { useAuthStore } from '@/stores/auth/auth.store';
import { useClientConfig } from '@/stores/client/client.store';
import type { AuthorizedEntity } from '@/types/auth/auth.types';
import { cn } from '@/utils/cn';

function entityKey(entity: AuthorizedEntity) {
  return `${entity.companyId}:${entity.legalEntityId ?? 'default'}`;
}

function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Active legal entity / company under the sidebar logo; switches via /auth/switch-entity. */
export function CompanyCard() {
  const { branding } = useClientConfig();
  const user = useAuthStore((state) => state.user);
  const t = useT();
  const [switching, setSwitching] = useState(false);

  const entitiesQuery = useQuery({
    queryKey: ['auth', 'entities', user?.id],
    queryFn: () => sessionService.listEntities(),
    enabled: Boolean(user?.id),
    staleTime: 60_000,
  });

  const entities = useMemo(() => {
    const fromApi = entitiesQuery.data ?? user?.availableEntities ?? [];
    if (fromApi.length > 0) return fromApi;
    if (!user) return [];
    return [
      {
        companyId: user.companyId,
        companyName: user.companyName,
        legalEntityId: user.legalEntityId,
        legalEntityName: user.legalEntityName,
        countryCode: user.countryCode,
        userId: user.id,
      } satisfies AuthorizedEntity,
    ];
  }, [entitiesQuery.data, user]);

  const current = useMemo(() => {
    const match = entities.find(
      (entity) =>
        entity.companyId === user?.companyId &&
        (entity.legalEntityId ?? null) === (user?.legalEntityId ?? null),
    );
    return match ?? entities[0];
  }, [entities, user?.companyId, user?.legalEntityId]);

  if (!user || !current) return null;

  const title = current.legalEntityName || current.companyName;
  const subtitle = current.legalEntityName
    ? `${current.companyName}${current.countryCode ? ` · ${current.countryCode}` : ''}`
    : branding.productName;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex w-full items-center gap-2.5 rounded-xl border bg-card p-2 text-left shadow-xs transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
        aria-label={`Entity: ${title}. Switch entity`}
        disabled={switching}
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#0f9e99] text-xs font-semibold text-white"
          aria-hidden
        >
          {initialsFor(title)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t('Legal entities')}
        </DropdownMenuLabel>
        {entities.map((entity) => {
          const selected = entityKey(entity) === entityKey(current);
          const label = entity.legalEntityName || entity.companyName;
          return (
            <DropdownMenuItem
              key={entityKey(entity)}
              aria-current={selected || undefined}
              className={cn('gap-2.5 py-1.5', selected && 'bg-accent font-medium')}
              disabled={switching}
              onSelect={() => {
                if (selected || switching) return;
                void (async () => {
                  setSwitching(true);
                  try {
                    await sessionService.switchEntity({
                      companyId: entity.companyId,
                      legalEntityId: entity.legalEntityId,
                    });
                    notify.success(`Switched to ${label}`);
                  } catch (error) {
                    notify.error(error instanceof Error ? error.message : 'Could not switch entity');
                  } finally {
                    setSwitching(false);
                  }
                })();
              }}
            >
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0f9e99]/80 text-[10px] font-semibold text-white"
                aria-hidden
              >
                {initialsFor(label)}
              </span>
              <span className="min-w-0">
                <span className="block truncate">{label}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {entity.companyName}
                  {entity.countryCode ? ` · ${entity.countryCode}` : ''}
                </span>
              </span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
