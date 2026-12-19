import { ArrowLeft, ArrowRight, CheckCircle2, Save, Upload, Users } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { GLOBAL_PAYROLL_ROUTES } from '../../constants/globalPayroll.constants';
import type { PayrollSetupStepKey } from '../../constants/payrollSetup.constants';

interface PayrollSetupStepFooterProps {
  previousStep: PayrollSetupStepKey | null;
  nextStep: PayrollSetupStepKey | null;
  onPrevious: () => void;
  onNext: () => void;
  showProfileActions?: boolean;
  showContinueToEmployees?: boolean;
  busy?: boolean;
  onSaveDraft?: () => void;
  onValidate?: () => void;
  onPublish?: () => void;
}

/** Bottom journey controls — only wires actions that the workspace already supports. */
export function PayrollSetupStepFooter({
  previousStep,
  nextStep,
  onPrevious,
  onNext,
  showProfileActions = false,
  showContinueToEmployees = false,
  busy = false,
  onSaveDraft,
  onValidate,
  onPublish,
}: PayrollSetupStepFooterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!previousStep || busy}
        onClick={onPrevious}
      >
        <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
        Previous Step
      </Button>

      <div className="flex flex-wrap items-center gap-2">
        {showProfileActions ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !onSaveDraft}
              onClick={onSaveDraft}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save Draft
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !onValidate}
              onClick={onValidate}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Validate
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy || !onPublish}
              onClick={onPublish}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Publish
            </Button>
          </>
        ) : null}

        {showContinueToEmployees ? (
          <Button type="button" size="sm" asChild>
            <Link to={GLOBAL_PAYROLL_ROUTES.employeePayrollSetup}>
              <Users className="mr-1.5 h-3.5 w-3.5" />
              Continue to Employee Payroll Setup
            </Link>
          </Button>
        ) : null}

        {nextStep ? (
          <Button type="button" size="sm" disabled={busy} onClick={onNext}>
            Next Step
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
