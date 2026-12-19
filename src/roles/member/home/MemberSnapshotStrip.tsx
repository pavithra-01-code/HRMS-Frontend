import { MetricCard } from '@/components/common/MetricCard';
import { useT } from '@/i18n/useTranslate';

export function MemberSnapshotStrip({
  leaveDays,
  waiting,
  present,
  working,
  onOpenLeave,
  onOpenWaiting,
  onOpenAttendance,
}: {
  leaveDays: number;
  waiting: number;
  present: number;
  working: number;
  onOpenLeave?: () => void;
  onOpenWaiting?: () => void;
  onOpenAttendance?: () => void;
}) {
  const t = useT();

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <MetricCard
        label={t('Leave balance')}
        value={String(leaveDays)}
        note={t('days remaining')}
        tone="violet"
        onClick={onOpenLeave}
      />
      <MetricCard
        label={t('Waiting on you')}
        value={String(waiting)}
        note={waiting === 1 ? t('open request') : t('open requests')}
        tone="warning"
        onClick={onOpenWaiting}
      />
      <MetricCard
        label={t('This month')}
        value={`${present}/${working}`}
        note={t('days present')}
        tone="success"
        onClick={onOpenAttendance}
      />
    </div>
  );
}
