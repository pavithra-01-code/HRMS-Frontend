import { CalendarDays, Clock3, MapPin, Plus, Timer } from 'lucide-react';
import { useCallback, useState } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { AttendanceRulesForm } from '../components/AttendanceRulesForm';
import { LeaveTypeDialog } from '../components/LeaveTypeDialog';
import { LeaveTypesTable } from '../components/LeaveTypesTable';
import { ShiftDialog } from '../components/ShiftDialog';
import { ShiftsPanel } from '../components/ShiftsPanel';
import { SummaryStrip } from '../components/SummaryStrip';
import { UnsavedTabDialogs } from '../components/UnsavedTabDialogs';
import { WeeklyOffForm } from '../components/WeeklyOffForm';
import { SETTINGS_ROUTES } from '../constants/settings.constants';
import { TIME_TAB_LABELS, TIME_TABS } from '../constants/time.constants';
import { useGuardedTabs } from '../hooks/useGuardedTabs';
import { useTimeMasters } from '../hooks/useTimeMasters';
import type { LeaveType, Shift } from '../types/time.types';
import { crossesMidnight } from '../utils/timeMasters';

/** Settings · Time masters: leave types, attendance rules, shifts and weekly-off policies. */
export default function TimeMastersPage() {
  const title = useNavItemLabel(SETTINGS_ROUTES.time, 'Time Masters');
  usePageTitle(title);

  const { can } = usePermission();
  const canManage = can(PERMISSIONS.TIME_CONFIG.MANAGE);
  const masters = useTimeMasters();
  const guard = useGuardedTabs(TIME_TABS, 'LEAVE');
  const [leaveDialog, setLeaveDialog] = useState<{ leaveType: LeaveType | null } | null>(null);
  const [shiftDialog, setShiftDialog] = useState<{ shift: Shift | null } | null>(null);

  const data = masters.data;
  const activeLeave = data?.leaveTypes.filter((leave) => leave.active) ?? [];
  const paidLeave = activeLeave.filter((leave) => leave.paid).length;
  const activeShifts = data?.shifts.filter((shift) => shift.active) ?? [];
  const overnight = activeShifts.filter((shift) => crossesMidnight(shift.start, shift.end)).length;
  const referenceShift = activeShifts.find((shift) => !crossesMidnight(shift.start, shift.end));
  const calendarsInUse = new Set(data?.weeklyOff.policies.map((policy) => policy.holidayCalendar));

  const onEditLeave = useCallback((leaveType: LeaveType) => setLeaveDialog({ leaveType }), []);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Leave types, attendance rules, shifts, and the weekly-off and holiday calendar each location follows."
        actions={
          canManage &&
          (guard.tab === 'LEAVE' ? (
            <Button onClick={() => setLeaveDialog({ leaveType: null })}>
              <Plus aria-hidden />
              Add leave type
            </Button>
          ) : guard.tab === 'SHIFTS' ? (
            <Button onClick={() => setShiftDialog({ shift: null })}>
              <Plus aria-hidden />
              Add shift
            </Button>
          ) : null)
        }
      />

      {data && (
        <SummaryStrip
          items={[
            {
              label: 'Active leave types',
              value: String(activeLeave.length),
              hint: `${paidLeave} paid · ${activeLeave.length - paidLeave} unpaid`,
              icon: CalendarDays,
            },
            {
              label: 'Grace period',
              value: `${data.attendance.graceMinutes} min`,
              hint: `Full day ${data.attendance.fullDayHours} h · half day ${data.attendance.halfDayHours} h`,
              icon: Clock3,
              tone: 'info',
            },
            {
              label: 'Active shifts',
              value: String(activeShifts.length),
              hint: overnight ? `${overnight} overnight` : 'All day shifts',
              icon: Timer,
              tone: 'violet',
            },
            {
              label: 'Locations covered',
              value: String(data.weeklyOff.policies.length),
              hint: `${calendarsInUse.size} holiday calendars in use`,
              icon: MapPin,
              tone: 'success',
            },
          ]}
        />
      )}

      <QueryState query={masters} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <Tabs value={guard.tab} onValueChange={guard.requestTab}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              {TIME_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab} className="px-3 py-1.5">
                  {TIME_TAB_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="LEAVE" className="mt-4">
              <LeaveTypesTable leaveTypes={loaded.leaveTypes} onEdit={onEditLeave} />
            </TabsContent>
            <TabsContent value="ATTENDANCE" className="mt-4">
              <AttendanceRulesForm
                rules={loaded.attendance}
                referenceShift={referenceShift}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
            <TabsContent value="SHIFTS" className="mt-4">
              <ShiftsPanel
                shifts={loaded.shifts}
                canEdit={canManage}
                onEdit={(shift) => setShiftDialog({ shift })}
              />
            </TabsContent>
            <TabsContent value="WEEKLY_OFF" className="mt-4">
              <WeeklyOffForm
                settings={loaded.weeklyOff}
                canEdit={canManage}
                onDirtyChange={guard.setDirty}
              />
            </TabsContent>
          </Tabs>
        )}
      </QueryState>

      <LeaveTypeDialog
        open={leaveDialog !== null}
        onOpenChange={(open) => !open && setLeaveDialog(null)}
        leaveType={leaveDialog?.leaveType ?? null}
      />
      <ShiftDialog
        open={shiftDialog !== null}
        onOpenChange={(open) => !open && setShiftDialog(null)}
        shift={shiftDialog?.shift ?? null}
      />
      <UnsavedTabDialogs guard={guard} />
    </PageTransition>
  );
}
