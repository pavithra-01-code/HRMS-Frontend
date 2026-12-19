import { BellRing, CheckCircle2, Circle, Download, Mail, Phone, UserRound } from 'lucide-react';

import aetramMark from '@/assets/images/brand/aetram-mark.png';
import { CountryFlag } from '@/components/common/CountryFlag';
import { DetailList } from '@/components/common/DetailList';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';
import { printStatement } from '@/utils/export/exportPdf';
import { getInitials } from '@/utils/format/formatName';

import type { AddonRow } from './kit';

export interface CompanyDetails {
  incorporated: string;
  cin: string;
  pan: string;
  gstin: string;
  address: string;
  website: string;
  payroll: string;
  financialYear: string;
  hr: { name: string; email: string; phone: string };
  departments: { name: string; people: number }[];
}

/** What a company profile needs before payslips and letters can use it. */
const SETUP_ITEMS = ['Legal details', 'Tax IDs', 'Bank details', 'Signatory', 'PF code'] as const;

const LOGOS: Record<string, string> = { aetram: aetramMark };

export function CompanyLogo({ row, className }: { row: AddonRow; className?: string }) {
  const logo = row.logo ? LOGOS[row.logo] : undefined;
  if (logo) {
    return (
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card p-1',
          className,
        )}
      >
        <img src={logo} alt="" className="size-full object-contain" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-gradient text-xs font-semibold text-primary-foreground',
        className,
      )}
    >
      {getInitials(row.name ?? '')}
    </span>
  );
}

const pendingItems = (row: AddonRow) =>
  row.setup === '100'
    ? []
    : row.pending
      ? row.pending.split(',').map((item) => item.trim())
      : [...SETUP_ITEMS];

/** Everything about one company: registration, contacts, setup and departments. */
export function CompanySheet({
  company,
  details,
  onOpenChange,
}: {
  company: AddonRow | null;
  details?: CompanyDetails;
  onOpenChange: (open: boolean) => void;
}) {
  const setup = Number(company?.setup) || 0;
  const pending = company ? pendingItems(company) : [];
  const employees = Number(company?.employees) || 0;
  const country = company?.country || 'India';

  const download = () => {
    if (!company) return;
    printStatement({
      filename: `${(company.code || company.name || 'company').toLowerCase()}-profile.pdf`,
      title: company.name ?? 'Company profile',
      subtitle: company.legal || 'Company profile',
      rows: [
        { label: 'Code', value: company.code ?? '—' },
        {
          label: 'Location',
          value: [company.city, company.state, country].filter(Boolean).join(', '),
        },
        { label: 'Employees', value: String(employees) },
        { label: 'Incorporated', value: details?.incorporated ?? '—' },
        { label: 'CIN', value: details?.cin ?? '—' },
        { label: 'PAN', value: details?.pan ?? '—' },
        { label: 'GSTIN', value: details?.gstin ?? '—' },
        { label: 'Registered office', value: details?.address ?? '—' },
        { label: 'Profile setup', value: `${setup}%` },
      ],
    });
    notify.success(`${company.name ?? 'Company'} profile is ready to print`);
  };

  return (
    <SideSheet
      open={company !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={company?.name}
      description={company?.legal || 'Legal name pending'}
      header={
        company && (
          <div className="flex items-center gap-3">
            <CompanyLogo row={company} className="size-14 rounded-xl p-1.5 text-base" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={company.active === 'No' ? 'Inactive' : 'Active'}
                tone={company.active === 'No' ? 'neutral' : 'success'}
              />
              <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-medium">
                {company.code}
              </span>
            </div>
          </div>
        )
      }
      footer={
        company && (
          <>
            {pending.length > 0 && (
              <Button
                variant="outline"
                onClick={() =>
                  notify.success('Reminder sent', `Asked the admin to add ${pending.join(', ')}`)
                }
              >
                <BellRing aria-hidden />
                Remind admin
              </Button>
            )}
            <Button onClick={download}>
              <Download aria-hidden />
              Download profile
            </Button>
          </>
        )
      }
    >
      {company && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">Employees</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{employees}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">Departments</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {details?.departments.length ?? (Number(company.departments) || 0)}
              </p>
            </div>
            <div className="flex items-center rounded-xl border p-3">
              <ProgressCell
                value={setup}
                label={`${company.name ?? 'Company'} profile ${setup}% complete`}
                fillClassName={
                  setup >= 100 ? 'bg-success' : setup >= 75 ? 'bg-primary' : 'bg-warning'
                }
              >
                Profile setup
              </ProgressCell>
            </div>
          </div>

          <SheetSection title="Registration">
            <DetailList
              items={[
                { label: 'Incorporated', value: details?.incorporated },
                { label: 'Financial year', value: details?.financialYear },
                { label: 'CIN', value: details?.cin },
                { label: 'PAN', value: details?.pan },
                { label: 'GSTIN', value: details?.gstin },
                { label: 'Payroll cycle', value: details?.payroll },
              ]}
            />
          </SheetSection>

          <SheetSection title="Registered office">
            <div className="flex items-start gap-3 rounded-lg border p-3">
              <CountryFlag country={country} className="mt-1" />
              <div className="min-w-0 text-sm">
                <p className="font-medium">
                  {[company.city, company.state].filter(Boolean).join(', ')}
                </p>
                <p className="text-muted-foreground">{details?.address ?? 'Address pending'}</p>
                {details?.website && <p className="mt-1 text-xs text-primary">{details.website}</p>}
              </div>
            </div>
          </SheetSection>

          {details && (
            <SheetSection title="HR contact">
              <div className="space-y-2 rounded-lg border p-3 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <UserRound className="size-4 text-muted-foreground" aria-hidden />
                  {details.hr.name}
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="size-4" aria-hidden />
                  {details.hr.email}
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-4" aria-hidden />
                  {details.hr.phone}
                </p>
              </div>
            </SheetSection>
          )}

          <SheetSection
            title="Profile setup"
            action={
              <span className="text-xs text-muted-foreground">
                {SETUP_ITEMS.length - pending.length}/{SETUP_ITEMS.length} done
              </span>
            }
          >
            <ul className="divide-y rounded-lg border">
              {SETUP_ITEMS.map((item) => {
                const missing = pending.includes(item);
                return (
                  <li key={item} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                    {missing ? (
                      <Circle className="size-4 text-muted-foreground" aria-hidden />
                    ) : (
                      <CheckCircle2 className="size-4 text-success" aria-hidden />
                    )}
                    <span className="flex-1">{item}</span>
                    <StatusBadge
                      label={missing ? 'Pending' : 'Added'}
                      tone={missing ? 'warning' : 'success'}
                    />
                  </li>
                );
              })}
            </ul>
          </SheetSection>

          {details && (
            <SheetSection
              title="Departments"
              action={<span className="text-xs text-muted-foreground">{employees} people</span>}
            >
              <ul className="divide-y rounded-lg border">
                {details.departments.map((department) => (
                  <li
                    key={department.name}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                  >
                    <span>{department.name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      <span className="font-medium text-foreground">{department.people}</span>{' '}
                      people · {employees ? Math.round((department.people / employees) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
