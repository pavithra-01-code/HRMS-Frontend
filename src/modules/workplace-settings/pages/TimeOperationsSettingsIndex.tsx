import { CalendarCheck, CalendarClock, CalendarDays, ClipboardList, Timer } from 'lucide-react';

import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useT } from '@/i18n/useTranslate';

import { SettingsLinkList } from '../components/SettingsLinkList';
import { OPS_LINKS } from '../constants/workplaceSettings.constants';

export default function TimeOperationsSettingsIndex() {
  const t = useT();
  usePageTitle(t('Time Operations'));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('Time Operations')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Shifts, holidays, leave and attendance policies.')}
        </p>
      </div>
      <SettingsLinkList
        items={[
          {
            title: t('Shift Management'),
            description: t('Work shifts and timing'),
            to: OPS_LINKS.shifts,
            icon: Timer,
          },
          {
            title: t('Holidays'),
            description: t('Company holiday calendar'),
            to: OPS_LINKS.holidays,
            icon: CalendarDays,
          },
          {
            title: t('Leave Types'),
            description: t('Casual, sick and other leave types'),
            to: OPS_LINKS.leaveTypes,
            icon: CalendarCheck,
          },
          {
            title: t('Leave Policies'),
            description: t('Accrual and eligibility rules'),
            to: OPS_LINKS.leavePolicies,
            icon: ClipboardList,
          },
          {
            title: t('Attendance Request Policies'),
            description: t('Regularisation, WFH and on-duty rules'),
            to: OPS_LINKS.attendanceRequestPolicies,
            icon: CalendarClock,
          },
          {
            title: t('Attendance Submission'),
            description: t('How attendance is captured and submitted'),
            to: OPS_LINKS.attendanceSubmission,
            icon: ClipboardList,
          },
        ]}
      />
    </div>
  );
}
