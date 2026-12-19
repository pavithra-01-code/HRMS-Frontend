import { Building2, CalendarDays, FileCheck2, Mail, Network, UserRound } from 'lucide-react';

import { parseIso } from '@/modules/ess/utils/dates';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import type { ExitContext } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

import { exitGlass } from './exitGlass';

function formatShortDate(iso?: string | null) {
  if (!iso) return '—';
  try {
    return parseIso(iso.slice(0, 10)).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function MetaItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Network;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-0.5 truncate text-sm font-medium text-foreground">{value?.trim() || '—'}</p>
      </div>
    </div>
  );
}

export function ExitEmployeeCard({
  context,
  noticeDays,
}: {
  context: ExitContext;
  noticeDays: number;
}) {
  const roleLine = [context.designationName, context.departmentName].filter(Boolean).join(' | ');
  const entity =
    context.employmentEntityClassification && context.employmentEntityClassification !== '—'
      ? context.employmentEntityClassification
      : context.employmentEntity;

  return (
    <div className={cn(exitGlass, 'p-4 sm:p-5')}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <PersonAvatar
            name={context.employeeName}
            code={context.employeeCode ?? undefined}
            designation={context.designationName ?? undefined}
            size="lg"
            previewable={false}
            className="size-14 ring-2 ring-white/15"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-base font-semibold sm:text-lg">{context.employeeName}</p>
              {context.employeeCode ? (
                <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground">
                  {context.employeeCode}
                </span>
              ) : null}
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">{roleLine || '—'}</p>
          </div>
        </div>

        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 lg:max-w-3xl lg:gap-x-6">
          <MetaItem icon={Network} label="Department" value={context.departmentName} />
          <MetaItem
            icon={UserRound}
            label="Reporting Manager"
            value={
              context.reportingManagerName?.trim() ||
              (context.hasReportingManager === false ? 'Not assigned — contact HR' : null)
            }
          />
          <MetaItem
            icon={CalendarDays}
            label="Date of Joining"
            value={formatShortDate(context.dateOfJoining)}
          />
          <MetaItem icon={Building2} label="Work Location" value={context.locationName} />
          <MetaItem icon={Building2} label="Employment Entity" value={entity} />
          <MetaItem icon={FileCheck2} label="Contractual Notice Period" value={`${noticeDays} Days`} />
          <MetaItem icon={UserRound} label="HR Partner / Owner" value={context.hrPartnerName} />
          <MetaItem icon={Mail} label="Official Email" value={context.companyEmail} />
        </div>
      </div>
      {context.hasReportingManager === false || !context.reportingManagerName?.trim() ? (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">
          Reporting manager is missing. You can save a draft, but submission requires HR to assign your
          manager first.
        </p>
      ) : null}
    </div>
  );
}
