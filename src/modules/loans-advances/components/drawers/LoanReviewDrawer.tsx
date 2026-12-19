import { useState, useEffect, useMemo, type FC } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertTriangle, FileText } from 'lucide-react';
import { LoanStatusBadge } from '../LoanStatusBadge';
import type { HrLoanAssessment, HrDecision } from '@/services/hrms/companyLoans';

type SupportingDocument = {
  name: string;
  uploadedAt?: string | null;
  type?: string | null;
  url?: string | null;
};

function parseSupportingDocuments(raw?: string | null): SupportingDocument[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item === 'string') return { name: item };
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

interface LoanReviewDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assessment: HrLoanAssessment | null;
  onDecide: (decision: HrDecision) => Promise<void>;
  loading?: boolean;
}

export const LoanReviewDrawer: FC<LoanReviewDrawerProps> = ({
  open,
  onOpenChange,
  assessment,
  onDecide,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState('details');

  const [action, setAction] = useState<'Approve' | 'Reject' | 'RequestClarification'>('Approve');
  const [approvedAmount, setApprovedAmount] = useState<number>(0);
  const [approvedTenure, setApprovedTenure] = useState<number>(0);
  const [comments, setComments] = useState<string>('');

  useEffect(() => {
    if (assessment) {
      setApprovedAmount(assessment.requestedAmount);
      setApprovedTenure(assessment.requestedTenureMonths);
      setComments('');
      setAction('Approve');
    }
    setActiveTab('details');
  }, [assessment, open]);

  const handleSubmit = async () => {
    await onDecide({
      action,
      approvedAmount: action === 'Approve' ? approvedAmount : null,
      approvedTenureMonths: action === 'Approve' ? approvedTenure : null,
      comments,
    });
  };

  const supportingDocuments = useMemo(
    () => parseSupportingDocuments(assessment?.supportingDocumentsJson),
    [assessment?.supportingDocumentsJson],
  );

  if (!assessment) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col h-full bg-background border-l shadow-2xl">
        {/* pr-14 keeps the header clear of the sheet's close (X) button; the status badge sits
            beside the title instead of being pushed into the corner under that button. */}
        <SheetHeader className="border-b py-4 pr-14 pl-6">
          <div className="flex flex-wrap items-center gap-3">
            <SheetTitle className="text-xl font-bold">HR Review: {assessment.requestNumber}</SheetTitle>
            <LoanStatusBadge status={assessment.status} />
          </div>
          <SheetDescription>
            Verify applicant eligibility, service tenure, debt capacity and determine HR recommendation.
          </SheetDescription>
        </SheetHeader>

        {/* 4 Horizontal Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 pt-2 pb-0 border-b bg-muted/20">
            <TabsList className="h-10 w-fit bg-transparent p-0 gap-1">
              <TabsTrigger value="details" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                1. Request Details
              </TabsTrigger>
              <TabsTrigger value="eligibility" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                2. Eligibility & Assessment
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                3. Documents
              </TabsTrigger>
              <TabsTrigger value="decision" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                4. HR Decision
              </TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="min-h-0 flex-1 p-6">
            {/* TAB 1: Request Details */}
            <TabsContent value="details" className="mt-0 space-y-4">
              <div className="grid grid-cols-2 gap-4 rounded-xl border p-4 bg-muted/10 text-sm">
                <div><span className="text-muted-foreground">Employee:</span> <span className="font-semibold">{assessment.employeeName} ({assessment.employeeCode})</span></div>
                <div><span className="text-muted-foreground">Department:</span> <span className="font-medium">{assessment.departmentName}</span></div>
                <div><span className="text-muted-foreground">Designation:</span> <span className="font-medium">{assessment.designationName}</span></div>
                <div><span className="text-muted-foreground">Joining Date:</span> <span className="font-medium">{assessment.joiningDate ?? 'N/A'}</span></div>
                <div><span className="text-muted-foreground">Monthly Salary Benchmark:</span> <span className="font-medium text-emerald-600">₹{assessment.currentMonthlySalary.toLocaleString()}</span></div>
                <div><span className="text-muted-foreground">Active Company Loans:</span> <span className="font-medium">{assessment.activeLoansCount} (Balance: ₹{assessment.activeLoansBalance.toLocaleString()})</span></div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="text-sm font-semibold">Loan Request Specifications</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border p-3 bg-muted/20 text-center">
                    <p className="text-xs text-muted-foreground">Requested Amount</p>
                    <p className="text-lg font-bold">₹{assessment.requestedAmount.toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg border p-3 bg-muted/20 text-center">
                    <p className="text-xs text-muted-foreground">Tenure</p>
                    <p className="text-lg font-bold">{assessment.requestedTenureMonths} Months</p>
                  </div>
                  <div className="rounded-lg border p-3 bg-muted/20 text-center">
                    <p className="text-xs text-muted-foreground">Estimated Monthly EMI</p>
                    <p className="text-lg font-bold text-primary">₹{assessment.estimatedEmi.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <Label className="text-sm font-semibold">Purpose & Stated Reason</Label>
                <div className="rounded-md border p-3 text-sm bg-background">
                  <p className="font-medium text-primary mb-1">{assessment.purpose}</p>
                  <p className="text-xs text-muted-foreground">{assessment.reason || 'No additional notes provided.'}</p>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Eligibility & Capacity Assessment */}
            <TabsContent value="eligibility" className="mt-0 space-y-4">
              <h4 className="text-sm font-semibold">Automated Server-Side Eligibility Assessment</h4>
              <div className="space-y-3">
                {assessment.eligibilityChecks.map((check, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-4 flex items-start gap-3 ${
                      check.passed
                        ? 'border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-rose-200 bg-rose-50/40 dark:bg-rose-950/20'
                    }`}
                  >
                    {check.passed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{check.ruleName}</span>
                        <Badge variant="outline" className={check.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}>
                          {check.passed ? 'Passed' : 'Failed'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">Policy Rule: {check.requirement}</p>
                      <p className="text-xs font-medium">Applicant Value: {check.actualValue}</p>
                      {check.warning && (
                        <p className="text-xs text-rose-700 dark:text-rose-400 font-medium flex items-center gap-1 mt-1">
                          <AlertTriangle className="h-3 w-3" /> {check.warning}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* TAB 3: Documents */}
            <TabsContent value="documents" className="mt-0 space-y-4">
              <div className="space-y-3 rounded-xl border p-4">
                <h4 className="text-sm font-semibold">Supporting Documents Submitted</h4>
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
                        <Badge variant="secondary">Uploaded</Badge>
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

            {/* TAB 4: HR Decision */}
            <TabsContent value="decision" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">HR Review Action *</Label>
                <div className="grid grid-cols-3 gap-3">
                  <Button
                    type="button"
                    variant={action === 'Approve' ? 'default' : 'outline'}
                    className={action === 'Approve' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                    onClick={() => setAction('Approve')}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant={action === 'Reject' ? 'default' : 'outline'}
                    className={action === 'Reject' ? 'bg-rose-600 hover:bg-rose-700' : ''}
                    onClick={() => setAction('Reject')}
                  >
                    Reject Application
                  </Button>
                  <Button
                    type="button"
                    variant={action === 'RequestClarification' ? 'default' : 'outline'}
                    className={action === 'RequestClarification' ? 'bg-amber-600 hover:bg-amber-700' : ''}
                    onClick={() => setAction('RequestClarification')}
                  >
                    Clarification Needed
                  </Button>
                </div>
              </div>

              {action === 'Approve' && (
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="apprAmount">Recommended Approved Amount (₹)</Label>
                    <Input
                      id="apprAmount"
                      type="number"
                      value={approvedAmount}
                      onChange={(e) => setApprovedAmount(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="apprTenure">Recommended Tenure (Months)</Label>
                    <Input
                      id="apprTenure"
                      type="number"
                      value={approvedTenure}
                      onChange={(e) => setApprovedTenure(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="hrNotes">HR Assessment Comments & Justification *</Label>
                <Textarea
                  id="hrNotes"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="State review findings, eligibility remarks or reasons for decision..."
                  rows={4}
                />
              </div>

            </TabsContent>
          </ScrollArea>

          <SheetFooter className="px-6 py-4 border-t flex flex-row items-center justify-between sm:justify-between bg-card">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Close
            </Button>
            <div className="flex items-center gap-3">
              {!comments.trim() && (
                <p className="text-xs text-muted-foreground">
                  Add HR assessment comments in{' '}
                  <button
                    type="button"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                    onClick={() => setActiveTab('decision')}
                  >
                    4. HR Decision
                  </button>{' '}
                  to submit.
                </p>
              )}
              <Button
                type="button"
                size="sm"
                onClick={handleSubmit}
                disabled={loading || !comments.trim()}
                className={action === 'Reject' ? 'bg-rose-600 hover:bg-rose-700' : ''}
              >
                Submit HR Decision
              </Button>
            </div>
          </SheetFooter>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
