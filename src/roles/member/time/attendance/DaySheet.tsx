import { format, isAfter, startOfDay } from 'date-fns';
import { Briefcase, ClipboardPen, History, House, Timer } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { attendanceApi, attendanceKeys } from '@/services/hrms/attendance';
import { cn } from '@/utils/cn';

import { BreakAnalysisPanel } from '../BreakAnalysisPanel';
import {
  KIND_LABEL,
  KIND_STYLE,
  dayKey,
  earlyBy,
  lateBy,
  shiftOf,
  type DayRecord,
} from './attendanceData';
import {
  REQUEST_META,
  STATUS_TONE,
  type AttendanceRequest,
  type RequestKind,
} from './attendanceRequests';
import { DaySessionTimeline } from './DaySessionTimeline';
import { formatAttendanceClock, formatDurationMinutes } from './formatAttendanceClock';

interface DaySheetProps {
  record: DayRecord | null;
  now: Date;
  requests: AttendanceRequest[];
  onOpenChange: (open: boolean) => void;
  onRequest: (kind: RequestKind, record: DayRecord) => void;
}

/** Daily attendance detail: sessions, optional gap notes, scheduled vs other breaks. */
export function DaySheet({ record, now, requests, onOpenChange, onRequest }: DaySheetProps) {
  const future = record ? isAfter(record.date, startOfDay(now)) : false;
  const forDay = record ? requests.filter((request) => request.date === dayKey(record.date)) : [];
  const [tab, setTab] = useState('summary');
  const [showAudit, setShowAudit] = useState(false);
  const dateKey = record ? dayKey(record.date) : '';

  const detailQuery = useQuery({
    queryKey: attendanceKeys.dayDetail(dateKey),
    queryFn: () => attendanceApi.dayDetail(dateKey),
    enabled: Boolean(record),
  });

  const shift = record ? shiftOf(record) : null;
  const detail = detailQuery.data;

  return (
    <Sheet
      open={record !== null}
      onOpenChange={(open) => {
        if (!open) {
          setTab('summary');
          setShowAudit(false);
        }
        onOpenChange(open);
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {record && (
          <>
            <SheetHeader>
              <div className="flex items-start justify-between gap-3 pr-6">
                <div>
                  <SheetTitle>
                    {format(record.date, 'EEE, d MMM yyyy')}
                    {detail?.shiftName || shift?.name
                      ? ` · ${detail?.shiftName ?? shift?.name}`
                      : ''}
                  </SheetTitle>
                  <SheetDescription>
                    {detail
                      ? `${formatAttendanceClock(detail.shiftStart)} – ${formatAttendanceClock(detail.shiftEnd)}`
                      : shift?.label}
                  </SheetDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-primary"
                  onClick={() => setShowAudit((value) => !value)}
                >
                  <History className="size-3.5" />
                  Audit History
                </Button>
              </div>
            </SheetHeader>
            <SheetBody className="space-y-5">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="w-full">
                  <TabsTrigger value="summary" className="flex-1">
                    Attendance Summary
                  </TabsTrigger>
                  <TabsTrigger value="breaks" className="flex-1">
                    Break Analysis
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4 space-y-5">
                  <span
                    className={cn(
                      'inline-flex rounded-md px-2 py-1 text-xs font-semibold',
                      KIND_STYLE[record.kind].soft,
                    )}
                  >
                    {record.title ?? KIND_LABEL[record.kind]}
                  </span>

                  {detailQuery.isLoading ? (
                    <LoadingState variant="rows" label="Loading day detail…" />
                  ) : detailQuery.isError ? (
                    <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
                      {getErrorMessage(detailQuery.error)}
                    </p>
                  ) : detail ? (
                    <>
                      <DaySessionTimeline detail={detail} dateKey={dateKey} />

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {[
                          {
                            label: 'First Check-In',
                            value: formatAttendanceClock(detail.firstCheckIn),
                            accent: 'border-l-success',
                          },
                          {
                            label: 'Last Check-Out',
                            value: formatAttendanceClock(detail.lastCheckOut),
                            accent: 'border-l-destructive',
                          },
                          {
                            label: 'Total Present Hours',
                            value: formatDurationMinutes(detail.totalWorkedMinutes),
                            accent: 'border-l-success',
                            valueClass: 'text-success',
                          },
                          {
                            label: 'Paid break',
                            value: formatDurationMinutes(detail.paidBreakMinutes ?? 0),
                            accent: 'border-l-info',
                          },
                          {
                            label: 'Break taken',
                            value: formatDurationMinutes(
                              detail.breakTakenMinutes ?? detail.otherBreakMinutes,
                            ),
                            accent: 'border-l-warning',
                            valueClass: 'text-warning',
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className={cn(
                              'rounded-lg border border-l-4 bg-card px-3 py-2 text-sm',
                              item.accent,
                            )}
                          >
                            <p className="text-[11px] text-muted-foreground">{item.label}</p>
                            <p
                              className={cn(
                                'font-semibold tabular-nums',
                                'valueClass' in item ? item.valueClass : undefined,
                              )}
                            >
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {(lateBy(record) > 0 || earlyBy(record) > 0) && (
                        <dl className="grid grid-cols-2 gap-2 text-sm">
                          {lateBy(record) > 0 ? (
                            <div className="rounded-lg border px-3 py-2">
                              <dt className="text-xs text-muted-foreground">Late by</dt>
                              <dd className="font-semibold text-destructive tabular-nums">
                                {lateBy(record)} min
                              </dd>
                            </div>
                          ) : null}
                          {earlyBy(record) > 0 ? (
                            <div className="rounded-lg border px-3 py-2">
                              <dt className="text-xs text-muted-foreground">Early by</dt>
                              <dd className="font-semibold text-destructive tabular-nums">
                                {earlyBy(record)} min
                              </dd>
                            </div>
                          ) : null}
                        </dl>
                      )}

                      {showAudit ? (
                        <section className="space-y-2 rounded-xl border px-3 py-3">
                          <h3 className="text-sm font-semibold">Audit History</h3>
                          {detail.auditHistory.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No note changes yet.</p>
                          ) : (
                            <ul className="space-y-2 text-xs">
                              {detail.auditHistory.map((entry, index) => (
                                <li key={`${entry.at}-${index}`} className="rounded-lg bg-muted/40 px-2 py-1.5">
                                  <span className="font-medium">{entry.action}</span>
                                  <span className="text-muted-foreground">
                                    {' '}
                                    · {format(new Date(entry.at), 'dd MMM yyyy HH:mm')}
                                  </span>
                                  <p className="mt-0.5 truncate text-muted-foreground">{entry.summary}</p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </section>
                      ) : null}
                    </>
                  ) : null}

                  {forDay.length > 0 && (
                    <section aria-labelledby="day-requests" className="space-y-2">
                      <h3 id="day-requests" className="text-sm font-semibold">
                        Requests for this day
                      </h3>
                      <ul className="space-y-2">
                        {forDay.map((request) => (
                          <li
                            key={request.id}
                            className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium">
                                {REQUEST_META[request.kind].tab}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {request.reason}
                              </span>
                            </span>
                            <StatusBadge label={request.status} tone={STATUS_TONE[request.status]} />
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </TabsContent>

                <TabsContent value="breaks" className="mt-4">
                  <BreakAnalysisPanel date={dateKey} />
                </TabsContent>
              </Tabs>
            </SheetBody>
            <SheetFooter className="flex-col gap-2">
              {!future && record.kind !== 'weekend' && record.kind !== 'holiday' && (
                <Button type="button" onClick={() => onRequest('regularization', record)}>
                  <ClipboardPen />
                  Regularize
                </Button>
              )}
              {record.kind !== 'weekend' && record.kind !== 'holiday' && (
                <Button type="button" variant="outline" onClick={() => onRequest('onduty', record)}>
                  <Briefcase />
                  Apply on duty
                </Button>
              )}
              {record.kind !== 'weekend' && record.kind !== 'holiday' && (
                <Button type="button" variant="outline" onClick={() => onRequest('wfh', record)}>
                  <House />
                  Apply WFH
                </Button>
              )}
              {(future || record.kind === 'today') && (
                <Button type="button" variant="outline" onClick={() => onRequest('hourly', record)}>
                  <Timer />
                  Request hourly permission
                </Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
