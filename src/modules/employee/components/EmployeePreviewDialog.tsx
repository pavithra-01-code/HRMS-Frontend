import {
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  IdCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

export interface EmployeePreviewData {
  fullName: string;
  avatarUrl: string;
  employeeId: string;
  code: string;
  designation: string;
  city?: string;
  office?: string;
  experience?: string;
  status?: 'Active' | 'On leave';
  email?: string;
  phone?: string;
}

interface EmployeePreviewDialogProps {
  employee: EmployeePreviewData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFullProfile: (employeeId: string) => void;
}

/** Mobile-style employee card preview (directory quick view). */
export function EmployeePreviewDialog({
  employee,
  open,
  onOpenChange,
  onOpenFullProfile,
}: EmployeePreviewDialogProps) {
  const city = employee?.city ?? 'Chennai, Tamil Nadu';
  const office = employee?.office ?? 'Head Office · Guindy';
  const experience = employee?.experience ?? '5+ Yrs';
  const tone = employee?.status === 'On leave' ? 'warning' : 'success';
  const statusLabel = employee?.status ?? 'Active';

  return (
    <Dialog open={open && employee !== null} onOpenChange={onOpenChange}>
      {employee ? (
        <DialogContent
          showCloseButton
          className="flex max-h-[min(92dvh,calc(100dvh-0.75rem))] w-[min(100vw-0.75rem,22rem)] max-w-[min(100vw-0.75rem,22rem)] flex-col gap-0 overflow-hidden rounded-[28px] border border-border/40 bg-card p-0 shadow-2xl sm:max-w-[22rem]"
        >
          <div className="relative w-full shrink-0 overflow-hidden bg-muted">
            <img
              src={employee.avatarUrl}
              alt=""
              className="aspect-[4/5] max-h-[min(36dvh,15rem)] w-full object-cover object-[50%_12%] sm:max-h-[min(40dvh,17rem)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[10%] min-h-6 max-h-10 bg-linear-to-t from-card/90 from-40% to-transparent"
            />
            <div className="absolute top-3 left-3">
              <StatusBadge label={statusLabel} tone={tone} className="bg-card/95 shadow-sm" />
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {employee.fullName}
                </h2>
                <BadgeCheck className="size-5 shrink-0 text-info" aria-label="Verified employee" />
              </div>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0 opacity-70" aria-hidden />
                {city}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Building2 className="size-3.5 shrink-0 opacity-70" aria-hidden />
                {office}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-2xl bg-muted/50 p-4 text-sm">
              <div className="col-span-2 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <dt className="text-xs text-muted-foreground">Employee Code</dt>
                  <dd className="text-base font-semibold tabular-nums">{employee.code}</dd>
                </div>
                <IdCard className="size-4 shrink-0 text-muted-foreground/70" aria-hidden />
              </div>
              <div className="space-y-0.5">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                  Experience
                </dt>
                <dd className="font-semibold">{experience}</dd>
              </div>
              <div className="space-y-0.5 text-right">
                <dt className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  Role
                  <BriefcaseBusiness className="size-3.5 shrink-0" aria-hidden />
                </dt>
                <dd className="line-clamp-2 font-semibold leading-snug">{employee.designation}</dd>
              </div>
            </dl>

            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-foreground px-3 py-2.5 text-background">
                <span className="truncate text-xs font-medium">Get In Touch</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {(
                    [
                      {
                        icon: Phone,
                        label: 'Call',
                        action: () =>
                          notify.info(
                            'Call',
                            employee.phone ?? 'Phone not on file for this demo.',
                          ),
                      },
                      {
                        icon: Mail,
                        label: 'Email',
                        action: () =>
                          notify.info('Email', employee.email ?? `${employee.fullName}@demo.com`),
                      },
                      {
                        icon: MessageCircle,
                        label: 'Message',
                        action: () => notify.info('Chat', 'Opens in Teams in production.'),
                      },
                    ] as const
                  ).map(({ icon: Icon, label, action }) => (
                    <button
                      key={label}
                      type="button"
                      className="flex size-8 items-center justify-center rounded-full bg-muted-foreground/25 text-background transition-colors hover:bg-muted-foreground/35"
                      aria-label={label}
                      onClick={action}
                    >
                      <Icon className="size-3.5" aria-hidden />
                    </button>
                  ))}
                </span>
              </div>
              <Button
                type="button"
                size="icon"
                aria-label="Open full profile"
                className={cn(
                  'size-12 shrink-0 rounded-full border-0 shadow-md',
                  'bg-linear-to-br from-violet-500 via-primary to-info text-primary-foreground hover:opacity-95',
                )}
                onClick={() => onOpenFullProfile(employee.employeeId)}
              >
                <ArrowUpRight className="size-5" aria-hidden />
              </Button>
            </div>
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
