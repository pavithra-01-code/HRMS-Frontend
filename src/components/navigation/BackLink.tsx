import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { flattenNavigation } from '@/hooks/modules/useNavigation';
import { historyIndex, pathnameOf } from '@/hooks/ui/useBackTrail';
import { useT } from '@/i18n/useTranslate';
import { useBackTrailStore } from '@/stores/navigation/backTrail.store';
import { cn } from '@/utils/cn';

import type { RoleNavigation } from './navigation.types';

/** "Back to <parent>" on pages opened from a button, link or menu inside another page. */
export function BackLink({
  navigation,
  className,
}: {
  navigation: RoleNavigation;
  className?: string;
}) {
  const t = useT();
  const navigate = useNavigate();
  const parent = useBackTrailStore((state) => state.trail.at(-1));
  if (!parent) return null;

  const label =
    flattenNavigation(navigation).find((item) => item.path === pathnameOf(parent.path))?.label ??
    parent.title;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn('h-8 gap-1.5 rounded-full pr-3.5 pl-2.5 text-[13px] font-medium', className)}
      onClick={() => {
        const here = historyIndex();
        if (here !== undefined && parent.index !== undefined && here === parent.index + 1) {
          void navigate(-1);
        } else {
          void navigate(parent.path);
        }
      }}
    >
      <ArrowLeft aria-hidden />
      <span className="max-w-72 truncate">{label ? `${t('Back to')} ${label}` : t('Back')}</span>
    </Button>
  );
}
