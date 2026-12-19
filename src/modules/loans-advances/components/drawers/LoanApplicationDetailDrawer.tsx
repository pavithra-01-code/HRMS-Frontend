import { useMemo, useState, type FC } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { LoanScheduleTable, type ScheduleRow } from '../LoanScheduleTable';
import { companyLoansApi, type LoanApplicationDetail } from '@/services/hrms/companyLoans';

interface LoanApplicationDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: LoanApplicationDetail | null;
}

type SupportingDocument = {
  name: string;
  uploadedAt?: string | null;
  type?: string | null;
  size?: number | null;
  url?: string | null;
};

function parseSupportingDocuments(raw?: string | null): SupportingDocument[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item === 'string') {
          return { name: item };
        }
        if (item && typeof item === 'object') {
          const row = item as Record<string, unknown>;
          const name =
            (typeof row.name === 'string' && row.name) ||
            (typeof row.fileName === 'string' && row.fileName) ||
            (typeof row.documentName === 'string' && row.documentName) ||
            null;
          if (!name) return null;
          return {
            name,
            uploadedAt:
              (typeof row.uploadedAt === 'string' && row.uploadedAt) ||
              (typeof row.uploadedOn === 'string' && row.uploadedOn) ||
              null,
            type: typeof row.type === 'string' ? row.type : null,
            size: typeof row.size === 'number' ? row.size : null,
            url: typeof row.url === 'string' ? row.url : null,
          } satisfies SupportingDocument;
        }
        return null;
      })
      .filter((item): item is SupportingDocument => Boolean(item));
  } catch {
    return [];
  }
}

function formatUploadedAt(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function documentTypeLabel(doc: SupportingDocument) {
  if (doc.type?.trim()) return doc.type.trim();
  const ext = doc.name.includes('.') ? doc.name.split('.').pop()?.toUpperCase() : null;
  return ext ? `${ext} Document` : 'Document';
}

export const LoanApplicationDetailDrawer: FC<LoanApplicationDetailDrawerProps> = ({
  open,
  onOpenChange,
  application,
}) => {
  const [activeTab, setActiveTab] = useState('details');

  const { data: scheduleData, isLoading: loadingSchedule } = useQuery({
    queryKey: [
      'preview-schedule',
      application?.publicId,
      application?.requestedAmount,
      application?.tenureMonths,
    ],
    queryFn: () =>
      application
        ? companyLoansApi.previewSchedule({
            principal: application.requestedAmount,
            tenureMonths: application.tenureMonths,
            interestMethod: 'ReducingBalance',
            annualRatePercent: 10.0,
          })
        : Promise.resolve({ lines: [], principalSum: 0, interestSum: 0 }),
    enabled: Boolean(application && open),
  });

  const previewSchedule = (scheduleData?.lines || []) as ScheduleRow[];
  const supportingDocuments = useMemo(
    () => parseSupportingDocuments(application?.supportingDocumentsJson),
    [application?.supportingDocumentsJson],
  );

  if (!application) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setActiveTab('details');
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent
        side="right"
        className="flex h-full max-h-screen w-full flex-col overflow-hidden border-l bg-background p-0 shadow-2xl sm:max-w-3xl"
      >
        <SheetHeader className="shrink-0 border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-bold">{application.requestNumber}</SheetTitle>
            <LoanStatusBadge status={application.status} />
          </div>
          <SheetDescription>
            {application.policyName} ({application.loanType}) · Applied on {application.appliedDate}
          </SheetDescription>
        </SheetHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="shrink-0 border-b bg-muted/20 px-6 pb-0 pt-2">
            <TabsList className="h-10 w-fit gap-1 bg-transparent p-0">
              <TabsTrigger
                value="details"
                className="rounded-md px-3.5 py-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                1. Application Details
              </TabsTrigger>
              <TabsTrigger
                value="documents"
                className="rounded-md px-3.5 py-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                2. Supporting Documents
              </TabsTrigger>
              <TabsTrigger
                value="schedule"
                className="rounded-md px-3.5 py-1.5 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                3. Repayment Preview
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-6 [scrollbar-width:thin]">
            <TabsContent value="details" className="mt-0 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border bg-muted/20 p-3 text-center">
                  <p className="text-xs text-muted-foreground">Requested Amount</p>
                  <p className="text-lg font-bold">₹{application.requestedAmount.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3 text-center">
                  <p className="text-xs text-muted-foreground">Tenure</p>
                  <p className="text-lg font-bold">{application.tenureMonths} Months</p>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3 text-center">
                  <p className="text-xs text-muted-foreground">Monthly EMI</p>
                  <p className="text-lg font-bold text-primary">
                    ₹
                    {application.monthlyInstallment.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border bg-muted/10 p-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Policy Code:</span>{' '}
                  <span className="font-semibold">{application.policyCode}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Purpose:</span>{' '}
                  <span className="font-medium text-primary">{application.purpose}</span>
                </div>
                {application.reason ? (
                  <div>
                    <span className="text-muted-foreground">Notes:</span> <span>{application.reason}</span>
                  </div>
                ) : null}
              </div>

              {(application.hrReviewComments || application.financeReviewComments) && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-sm font-semibold">Reviewer Notes</h4>
                  {application.hrReviewComments ? (
                    <div className="rounded-lg border bg-muted/20 p-3 text-xs">
                      <p className="mb-1 font-semibold text-muted-foreground">HR Review Comments:</p>
                      <p>{application.hrReviewComments}</p>
                    </div>
                  ) : null}
                  {application.financeReviewComments ? (
                    <div className="rounded-lg border bg-muted/20 p-3 text-xs">
                      <p className="mb-1 font-semibold text-muted-foreground">Finance Comments:</p>
                      <p>{application.financeReviewComments}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </TabsContent>

            <TabsContent value="documents" className="mt-0 space-y-4">
              <div className="space-y-3 rounded-xl border p-4">
                <h4 className="text-sm font-semibold">Submitted Files</h4>
                {supportingDocuments.length > 0 ? (
                  <div className="space-y-2">
                    {supportingDocuments.map((doc) => (
                      <div
                        key={`${doc.name}-${doc.uploadedAt ?? ''}`}
                        className="flex items-center gap-3 rounded-lg border bg-muted/20 px-3 py-2.5"
                      >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <FileText className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{doc.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {documentTypeLabel(doc)}
                            {formatUploadedAt(doc.uploadedAt)
                              ? ` · Uploaded ${formatUploadedAt(doc.uploadedAt)}`
                              : null}
                          </p>
                        </div>
                        {doc.url ? (
                          <Button type="button" variant="outline" size="sm" className="h-8 text-xs" asChild>
                            <a href={doc.url} target="_blank" rel="noreferrer">
                              Open
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No supporting documents uploaded.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="schedule" className="mt-0 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Estimated Amortization Schedule</h4>
                <span className="text-xs text-muted-foreground">
                  {application.tenureMonths} Monthly Deductions
                </span>
              </div>
              {loadingSchedule ? (
                <p className="text-sm text-muted-foreground">Loading repayment preview...</p>
              ) : (
                <LoanScheduleTable
                  schedule={previewSchedule}
                  totalPrincipal={application.requestedAmount}
                />
              )}
            </TabsContent>
          </div>

          <SheetFooter className="flex shrink-0 flex-row items-center justify-end border-t bg-card px-6 py-4">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </SheetFooter>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
