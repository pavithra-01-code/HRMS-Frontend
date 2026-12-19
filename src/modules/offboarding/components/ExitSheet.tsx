import { BadgeCheck, Download, Wallet } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Stepper } from '@/components/common/Stepper';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  CLEARANCE_META,
  EXIT_STAGE_META,
  EXIT_STEPS,
  EXIT_TYPE_META,
  SETTLEMENT_STATUS_META,
  type ClearanceDepartment,
  type SettlementAction,
} from '../constants/offboarding.constants';
import type { ExitCase } from '../types/offboarding.types';
import { clearedCount, exitStage, noticeProgress } from '../utils/exitProgress';
import { SettlementStatement } from './SettlementStatement';

interface ExitSheetProps {
  exit: ExitCase | null;
  onOpenChange: (open: boolean) => void;
  onClearance: (exit: ExitCase, department: ClearanceDepartment, cleared: boolean) => void;
  onSettlement: (exit: ExitCase, action: SettlementAction) => void;
  onDownloadLetter: (exit: ExitCase) => void;
  pending: boolean;
}

export function ExitSheet({
  exit,
  onOpenChange,
  onClearance,
  onSettlement,
  onDownloadLetter,
  pending,
}: ExitSheetProps) {
  const format = useFormatters();
  const today = new Date();
  const stage = exit && exitStage(exit, today);
  const notice = exit && noticeProgress(exit, today);
  const stepIndex =
    stage === 'RELIEVED' ? EXIT_STEPS.length : EXIT_STEPS.findIndex((step) => step.key === stage);
  const locked = exit?.settlement.status !== 'DRAFT';

  return (
    <SideSheet
      open={exit !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={exit?.employee.fullName}
      description={exit && `${exit.employee.designation} · ${exit.employee.departmentName}`}
      header={
        exit &&
        stage && (
          <div className="flex items-center gap-3">
            <PreviewableEmployeeAvatar
              name={exit.employee.fullName}
              src={exit.employee.avatarUrl}
              size="lg"
              employee={exit.employee}
            />
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge
                tone={EXIT_STAGE_META[stage].tone}
                label={EXIT_STAGE_META[stage].label}
              />
              <StatusBadge
                tone={EXIT_TYPE_META[exit.exitType].tone}
                label={EXIT_TYPE_META[exit.exitType].label}
                dot={false}
              />
            </div>
          </div>
        )
      }
      footer={
        exit &&
        stage && (
          <>
            <Button
              variant="outline"
              disabled={stage !== 'RELIEVED'}
              onClick={() => onDownloadLetter(exit)}
            >
              <Download aria-hidden />
              Relieving letter
            </Button>
            {exit.settlement.status === 'DRAFT' && (
              <Button
                disabled={pending || stage !== 'SETTLEMENT'}
                onClick={() => onSettlement(exit, 'APPROVE')}
              >
                <BadgeCheck aria-hidden />
                Approve F&amp;F
              </Button>
            )}
            {exit.settlement.status === 'APPROVED' && (
              <Button disabled={pending} onClick={() => onSettlement(exit, 'PAY')}>
                <Wallet aria-hidden />
                Mark as paid
              </Button>
            )}
          </>
        )
      }
    >
      {exit && notice && stage && (
        <>
          <Stepper steps={EXIT_STEPS} current={stepIndex} variant="compact" />

          <DetailList
            items={[
              { label: 'Employee code', value: exit.employee.code },
              { label: 'Joined on', value: format.date(exit.employee.dateOfJoining) },
              { label: 'Resigned on', value: format.date(exit.resignedOn) },
              { label: 'Last working day', value: format.date(exit.lastWorkingDay) },
              {
                label: 'Notice period',
                value: `${notice.planned} days (policy ${exit.noticeDays})`,
              },
              { label: 'Reason', value: exit.reason },
              { label: 'Eligible for rehire', value: exit.rehireEligible ? 'Yes' : 'No' },
              {
                label: 'Settlement',
                value: SETTLEMENT_STATUS_META[exit.settlement.status].label,
              },
            ]}
          />

          <SheetSection
            title="Clearance"
            action={
              <span className="text-xs text-muted-foreground">
                {clearedCount(exit)}/{exit.clearances.length} cleared
              </span>
            }
          >
            <ul className="divide-y rounded-lg border">
              {exit.clearances.map((clearance) => {
                const meta = CLEARANCE_META[clearance.department];
                const cleared = clearance.status === 'CLEARED';
                const id = `clearance-${exit.id}-${clearance.department}`;
                return (
                  <li key={clearance.department} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <label htmlFor={id} className="block text-[13px] font-medium">
                        {meta.label}
                      </label>
                      <p className={cn('text-xs text-muted-foreground', cleared && 'text-success')}>
                        {cleared
                          ? `${clearance.note ?? 'Cleared'} · ${clearance.clearedBy ?? ''}${
                              clearance.clearedAt ? `, ${format.date(clearance.clearedAt)}` : ''
                            }`
                          : meta.description}
                      </p>
                    </div>
                    <Switch
                      id={id}
                      checked={cleared}
                      disabled={locked || pending}
                      onCheckedChange={(checked) =>
                        onClearance(exit, clearance.department, checked)
                      }
                    />
                  </li>
                );
              })}
            </ul>
            {locked && (
              <p className="text-xs text-muted-foreground">
                Clearances are locked because the settlement has been approved.
              </p>
            )}
          </SheetSection>

          <SheetSection
            title="Full & final settlement"
            action={
              <StatusBadge
                tone={SETTLEMENT_STATUS_META[exit.settlement.status].tone}
                label={SETTLEMENT_STATUS_META[exit.settlement.status].label}
              />
            }
          >
            <SettlementStatement lines={exit.settlement.lines} />
            <p className="text-xs text-muted-foreground">
              {exit.settlement.paidOn
                ? `Paid on ${format.date(exit.settlement.paidOn)}${
                    exit.settlement.approvedBy ? `, approved by ${exit.settlement.approvedBy}` : ''
                  }.`
                : stage === 'NOTICE' || stage === 'CLEARANCE'
                  ? 'Estimate. It can be approved after the last working day, once every department has cleared.'
                  : 'Ready for approval and payout with the next payroll run.'}
            </p>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
