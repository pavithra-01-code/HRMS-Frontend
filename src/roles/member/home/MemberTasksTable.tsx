import { CalendarCheck, Clock3 } from 'lucide-react';
import { Link } from 'react-router';

import { DashboardFeed } from '@/components/common/DashboardFeed';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/useTranslate';

import { SectionCard } from '../components/SectionCard';

import { MEMBER_HOME_ROUTES, taskTone, type MemberTask } from './memberDashboard.utils';

export function MemberTasksTable({
  tasks,
  onOpen,
}: {
  tasks: MemberTask[];
  onOpen?: () => void;
}) {
  const t = useT();
  const pending = tasks.filter((task) => /pend|review|submit/i.test(task.status)).length;

  return (
    <SectionCard
      className="h-full"
      contentClassName="min-h-0"
      title="My tasks & requests"
      description={
        tasks.length
          ? t('{pending} waiting · {total} latest', { pending, total: tasks.length })
          : 'Leave and attendance requests land here'
      }
      onOpen={onOpen}
      action={
        <Button variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
          <Link to={MEMBER_HOME_ROUTES.leave}>{t('View all')}</Link>
        </Button>
      }
    >
      <DashboardFeed
        emptyTitle={t('Nothing waiting on you')}
        emptyHint={t('New leave or regularization requests will show here.')}
        actionLabel={t('Open')}
        filters={[
          { id: 'all', label: t('All'), match: () => true },
          {
            id: 'waiting',
            label: t('Waiting'),
            match: (item) => /pend|review|submit/i.test(item.badge ?? ''),
          },
          {
            id: 'done',
            label: t('Done'),
            match: (item) => /approv|complete|reject/i.test(item.badge ?? ''),
          },
        ]}
        items={tasks.map((task) => {
          const leave = task.type.toLowerCase().includes('leave');
          return {
            id: task.id,
            title: task.type,
            subtitle: task.subject,
            badge: task.status,
            badgeTone: taskTone(task.status),
            href: task.href,
            icon: leave ? CalendarCheck : Clock3,
            iconTone: leave ? 'primary' : 'warning',
          };
        })}
      />
    </SectionCard>
  );
}
