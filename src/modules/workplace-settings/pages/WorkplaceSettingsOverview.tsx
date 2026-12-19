import { Link } from 'react-router';

import { useAuth } from '@/hooks/auth/useAuth';
import { usePermission } from '@/hooks/auth/usePermission';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

import { WORKPLACE_SETTINGS_CARDS } from '../constants/workplaceSettings.constants';

export default function WorkplaceSettingsOverview() {
  const { user } = useAuth();
  const { check } = usePermission();
  const t = useT();
  usePageTitle(t('Workplace Settings'));

  const cards = WORKPLACE_SETTINGS_CARDS.filter(
    (card) => !card.anyOf?.length || check({ anyOf: card.anyOf }),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="overflow-hidden rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-md md:p-8">
        <p className="text-xs font-semibold tracking-wide uppercase opacity-90">
          {user?.companyName ?? 'AETRAM'}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
          {t('Configure your Workspace')}
        </h1>
        <p className="mt-2 max-w-xl text-sm opacity-90">
          {t(
            'Manage personal preferences and organisation configuration from one place. Changes apply according to your permissions.',
          )}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              to={card.path}
              className={cn(
                'group flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-sm transition-all',
                'hover:border-primary/40 hover:shadow-md',
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-base font-semibold">{t(card.label)}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {t(card.description)}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
