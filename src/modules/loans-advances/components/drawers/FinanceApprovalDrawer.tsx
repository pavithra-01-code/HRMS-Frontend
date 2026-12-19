import { useState, useEffect, type FC } from 'react';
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
import { Card, CardContent } from '@/components/ui/card';
import { LoanStatusBadge } from '../LoanStatusBadge';
import type { FinanceQueueItem, FinanceDecision } from '@/services/hrms/companyLoans';

interface FinanceApprovalDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: FinanceQueueItem | null;
  onDecide: (decision: FinanceDecision) => Promise<void>;
  loading?: boolean;
}

export const FinanceApprovalDrawer: FC<FinanceApprovalDrawerProps> = ({
  open,
  onOpenChange,
  item,
  onDecide,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState('details');

  const [action, setAction] = useState<'Approve' | 'Reject' | 'Hold'>('Approve');
  const [approvedAmount, setApprovedAmount] = useState<number>(0);
  const [comments, setComments] = useState<string>('');

  useEffect(() => {
    if (item) {
      setApprovedAmount(item.hrApprovedAmount);
      setComments('');
      setAction('Approve');
    }
    setActiveTab('details');
  }, [item, open]);

  const handleSubmit = async () => {
    await onDecide({
      action,
      approvedAmount: action === 'Approve' ? approvedAmount : null,
      comments,
    });
  };

  if (!item) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col h-full bg-background border-l shadow-2xl">
        <SheetHeader className="px-6 py-4 border-b">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-bold">Finance Approval: {item.requestNumber}</SheetTitle>
            <LoanStatusBadge status={item.status} />
          </div>
          <SheetDescription>
            Financial review and budget sanctioning before placement into the disbursement queue.
          </SheetDescription>
        </SheetHeader>

        {/* 3 Horizontal Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 pt-2 pb-0 border-b bg-muted/20">
            <TabsList className="h-10 w-fit bg-transparent p-0 gap-1">
              <TabsTrigger value="details" className="text-xs px-4 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                1. Request Details
              </TabsTrigger>
              <TabsTrigger value="viability" className="text-xs px-4 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                2. Financial Viability
              </TabsTrigger>
              <TabsTrigger value="decision" className="text-xs px-4 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                3. Approval Decision
              </TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="flex-1 p-6">
            {/* TAB 1: Request Details */}
            <TabsContent value="details" className="mt-0 space-y-4">
              <div className="grid grid-cols-2 gap-4 rounded-xl border p-4 bg-muted/10 text-sm">
                <div><span className="text-muted-foreground">Employee:</span> <span className="font-semibold">{item.employeeName}</span></div>
                <div><span className="text-muted-foreground">Department:</span> <span className="font-medium">{item.departmentName}</span></div>
                <div><span className="text-muted-foreground">Policy:</span> <span className="font-medium">{item.policyName}</span></div>
                <div><span className="text-muted-foreground">HR Approved On:</span> <span className="font-medium">{item.hrApprovalDate ? new Date(item.hrApprovalDate).toLocaleDateString() : 'Recent'}</span></div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">HR Approved Principal</p>
                  <p className="text-lg font-bold text-emerald-600">₹{item.hrApprovedAmount.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Approved Tenure</p>
                  <p className="text-lg font-bold">{item.tenureMonths} Months</p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Scheduled EMI</p>
                  <p className="text-lg font-bold text-primary">₹{item.estimatedEmi.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Financial Viability */}
            <TabsContent value="viability" className="mt-0 space-y-4">
              <Card className="bg-muted/20">
                <CardContent className="p-4 space-y-3">
                  <h4 className="text-sm font-semibold">Treasury & Payroll Viability Assessment</h4>
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <p>• Department employee loan pool quota: <strong>Healthy / Within Allocated Limits</strong></p>
                    <p>• Recovery start rule: Begins on the first scheduled payroll cycle following actual disbursement date.</p>
                    <p>• Post-tax deduction configuration: Automatic priority LOAN_EMI tag reserved for payroll engine.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: Decision */}
            <TabsContent value="decision" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Finance Action *</Label>
                <div className="grid grid-cols-3 gap-3">
                  <Button
                    type="button"
                    variant={action === 'Approve' ? 'default' : 'outline'}
                    className={action === 'Approve' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                    onClick={() => setAction('Approve')}
                  >
                    Sanction & Approve
                  </Button>
                  <Button
                    type="button"
                    variant={action === 'Reject' ? 'default' : 'outline'}
                    className={action === 'Reject' ? 'bg-rose-600 hover:bg-rose-700' : ''}
                    onClick={() => setAction('Reject')}
                  >
                    Reject Sanction
                  </Button>
                  <Button
                    type="button"
                    variant={action === 'Hold' ? 'default' : 'outline'}
                    className={action === 'Hold' ? 'bg-amber-600 hover:bg-amber-700' : ''}
                    onClick={() => setAction('Hold')}
                  >
                    Put on Hold
                  </Button>
                </div>
              </div>

              {action === 'Approve' && (
                <div className="space-y-1.5 pt-2">
                  <Label htmlFor="finAmount">Sanctioned Disbursement Amount (₹)</Label>
                  <Input
                    id="finAmount"
                    type="number"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">May be adjusted if partial sanction is required.</p>
                </div>
              )}

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="finNotes">Finance Review Notes *</Label>
                <Textarea
                  id="finNotes"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Sanction code, treasury authorization remarks, or hold reason..."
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
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit}
              disabled={loading || !comments}
              className={action === 'Reject' ? 'bg-rose-600 hover:bg-rose-700' : ''}
            >
              Submit Finance Sanction
            </Button>
          </SheetFooter>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
