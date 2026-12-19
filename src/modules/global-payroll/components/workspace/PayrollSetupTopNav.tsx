import {
  Building2,
  Calculator,
  Coins,
  FileSpreadsheet,
  FileText,
  Gavel,
  Globe2,
  Layers,
  Layers3,
  Sigma,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { useSubtabSwitches } from '@/hooks/modules/useSubtabSwitches';
import { cn } from '@/utils/cn';

import {
  PAYROLL_SETUP_GROUPS,
  getPayrollSetupGroupForStep,
  type PayrollSetupGroupKey,
  type PayrollSetupStepKey,
  type StepStatusTone,
} from '../../constants/payrollSetup.constants';

const GROUP_ICONS: Record<PayrollSetupGroupKey, LucideIcon> = {
  'company-country': Building2,
  'payroll-setup': Calculator,
  'salary-structures': FileSpreadsheet,
  'employee-payroll-setup': Users,
  'document-configuration': FileText,
};

const STEP_ICONS: Record<PayrollSetupStepKey, LucideIcon> = {
  organization: Building2,
  'legal-entities': Layers3,
  'country-packs': Globe2,
  'global-components': Layers,
  'statutory-rules': Gavel,
  'formula-builder': Sigma,
  'loan-advance-policies': Coins,
  'salary-structures': FileSpreadsheet,
  'employee-payroll-setup': Users,
  'payslip-templates': FileText,
};

interface PayrollSetupTopNavProps {
  activeStep: PayrollSetupStepKey;
  onSelectStep: (step: PayrollSetupStepKey) => void;
  onSelectGroup: (groupKey: PayrollSetupGroupKey) => void;
  stepStatus?: Partial<Record<PayrollSetupStepKey, StepStatusTone>>;
  className?: string;
}

/** Streamlined horizontal tabs + sub-tabs for Global Payroll configuration. */
export function PayrollSetupTopNav({
  activeStep,
  onSelectStep,
  onSelectGroup,
  stepStatus = {},
  className,
}: PayrollSetupTopNavProps) {
  const activeGroup = getPayrollSetupGroupForStep(activeStep);
  // Sections and steps switched off in Access Control → Modules are hidden.
  const { isOn } = useSubtabSwitches('global-payroll.payroll-setup');
  const groups = PAYROLL_SETUP_GROUPS.filter((group) => isOn(group.key));
  const steps = activeGroup.steps.filter((step) => isOn(step.key));

  return (
    <div className={cn('space-y-2', className)}>
      <div
        role="tablist"
        aria-label="Payroll Setup categories"
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/30 p-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((group) => {
          const Icon = GROUP_ICONS[group.key];
          const active = group.key === activeGroup.key;
          return (
            <button
              key={group.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectGroup(group.key)}
              className={cn(
                'flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                active
                  ? 'bg-background text-foreground shadow-sm dark:bg-card'
                  : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate text-[11px] font-semibold tracking-wide uppercase">
                {group.label}
              </span>
            </button>
          );
        })}
      </div>

      {steps.length > 1 ? (
        <div
          role="tablist"
          aria-label={`${activeGroup.label} screens`}
          className="flex [scrollbar-width:none] gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {steps.map((step) => {
            const Icon = STEP_ICONS[step.key];
            const active = step.key === activeStep;
            const status = stepStatus[step.key];
            return (
              <button
                key={step.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectStep(step.key)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="whitespace-nowrap">{step.label}</span>
                {status === 'completed' ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    title="Ready"
                    aria-hidden
                  />
                ) : status === 'action_required' ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                    title="Action required"
                    aria-hidden
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
