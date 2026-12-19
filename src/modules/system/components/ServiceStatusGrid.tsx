import {
  Bot,
  Database,
  Fingerprint,
  FolderArchive,
  Landmark,
  Mail,
  Server,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  DOWNTIME_BAD_DAY_MIN,
  LATENCY_WARN_MS,
  SERVICE_STATUS_META,
  UPTIME_WINDOW_DAYS,
  type ServiceKey,
  type ServiceStatus,
} from '../constants/system.constants';
import type { ServiceHealth } from '../types/system.types';
import { uptimeTone } from '../utils/systemHealth';

const SERVICE_ICONS: Record<ServiceKey, LucideIcon> = {
  api: Server,
  auth: ShieldCheck,
  database: Database,
  storage: FolderArchive,
  messaging: Mail,
  payroll: Landmark,
  ai: Bot,
  biometric: Fingerprint,
};

const STATUS_CHIP: Record<ServiceStatus, string> = {
  OPERATIONAL: TONE_STYLES.primary.soft,
  DEGRADED: TONE_STYLES.warning.soft,
  OUTAGE: TONE_STYLES.danger.soft,
};

const UPTIME_TEXT: Record<ReturnType<typeof uptimeTone>, string> = {
  success: '',
  warning: 'text-warning',
  danger: 'text-destructive',
};

const dayFill = (minutes: number) => {
  if (!minutes) return 'bg-success/70';
  return minutes >= DOWNTIME_BAD_DAY_MIN ? 'bg-destructive' : 'bg-warning';
};

/** One bar per day, oldest on the left, coloured by how long the service was down. */
function DowntimeStrip({ service }: { service: ServiceHealth }) {
  const format = useFormatters();
  const today = new Date();
  const days = service.dailyDowntime.length;
  const badDays = service.dailyDowntime.filter(Boolean).length;
  return (
    <div className="space-y-1">
      <div
        className="flex h-6 items-end gap-px"
        role="img"
        aria-label={`${service.name}: downtime on ${badDays} of the last ${days} days`}
      >
        {service.dailyDowntime.map((minutes, index) => {
          const day = new Date(today);
          day.setDate(today.getDate() - (days - 1 - index));
          return (
            <span
              key={day.toDateString()}
              title={`${format.date(day)}: ${minutes ? `${minutes} min down` : 'No downtime'}`}
              className={cn('h-full min-w-0 flex-1 rounded-[2px]', dayFill(minutes))}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>{UPTIME_WINDOW_DAYS} days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

export function ServiceStatusGrid({ services }: { services: readonly ServiceHealth[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {services.map((service) => {
        const Icon = SERVICE_ICONS[service.key];
        const status = SERVICE_STATUS_META[service.status];
        const slow = service.latencyP95Ms > LATENCY_WARN_MS;
        return (
          <li key={service.key}>
            <Card
              className={cn(
                'h-full gap-0 py-0',
                service.status === 'DEGRADED' && 'border-warning/50',
                service.status === 'OUTAGE' && 'border-destructive/50',
              )}
            >
              <CardContent className="flex h-full flex-col gap-3 p-4">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-lg',
                      STATUS_CHIP[service.status],
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{service.name}</p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {service.description}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={status.tone} label={status.label} />
                  {service.note && (
                    <span className="text-xs text-muted-foreground">{service.note}</span>
                  )}
                </div>
                <dl className="mt-auto grid grid-cols-2 gap-2 text-[13px]">
                  <div>
                    <dt className="text-xs text-muted-foreground">Uptime (30d)</dt>
                    <dd
                      className={cn(
                        'font-semibold tabular-nums',
                        UPTIME_TEXT[uptimeTone(service.uptime)],
                      )}
                    >
                      {service.uptime}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">p95 latency</dt>
                    <dd className={cn('font-semibold tabular-nums', slow && 'text-warning')}>
                      {service.latencyP95Ms} ms
                    </dd>
                  </div>
                </dl>
                <DowntimeStrip service={service} />
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
