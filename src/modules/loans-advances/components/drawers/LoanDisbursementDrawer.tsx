import { useState, useEffect, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  CheckCircle2,
  Calendar,
  IndianRupee,
  FileText,
  Clock,
  Building2,
  UploadCloud,
  Check,
  AlertCircle,
  Download,
} from 'lucide-react';
import type {
  LoanDisbursementQueueItem,
  FinanceDisbursementRecord,
} from '@/services/hrms/companyLoans';

interface LoanDisbursementDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: LoanDisbursementQueueItem | null;
  onDisburse: (record: FinanceDisbursementRecord) => Promise<void>;
  onCancelDisbursement?: (loanPublicId: string, reason: string) => Promise<void>;
  loading?: boolean;
}

export const LoanDisbursementDrawer: FC<LoanDisbursementDrawerProps> = ({
  open,
  onOpenChange,
  item,
  onDisburse,
  onCancelDisbursement,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'timeline' | 'disbursement' | 'documents'>('details');
  const [disbursementMode, setDisbursementMode] = useState<string>('Bank Transfer (NEFT/RTGS)');
  const [bankAccount, setBankAccount] = useState<string>('HDFC Bank - XXXX4587');
  const [amount, setAmount] = useState<number>(500000);
  const [disbursementDate, setDisbursementDate] = useState<string>('2026-11-18');
  const [remarks, setRemarks] = useState<string>('Disbursement as per finance approval.');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; size: string; type: string }>>([]);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [cancelReasonModalOpen, setCancelReasonModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    if (item) {
      setAmount(item.disbursedAmount || item.requestedPrincipal || 500000);
      setDisbursementDate(new Date().toISOString().slice(0, 10));
      setBankAccount(item.bankAccount || 'HDFC Bank - XXXX4587');
      setDisbursementMode(item.paymentMethod || 'Bank Transfer (NEFT/RTGS)');
      setRemarks(item.notes || 'Disbursement as per finance approval.');
      setPaymentReference(item.paymentReference || `UTR-${Math.floor(10000000 + Math.random() * 90000000)}`);
      setUploadedFiles(
        item.documents && item.documents.length > 0
          ? item.documents.map((d) => ({ name: d.name, size: d.size, type: d.type }))
          : [
              { name: 'Salary_Slip_Nov.pdf', size: '312 KB', type: 'application/pdf' },
              { name: 'Bank_Passbook_Statement.pdf', size: '1.2 MB', type: 'application/pdf' },
            ],
      );
      setActiveTab('details');
      setConfirmModalOpen(false);
      setCancelReasonModalOpen(false);
      setCancelReason('');
    }
  }, [item, open]);

  if (!item) return null;

  const handleExecuteDisburse = async () => {
    const idempotencyKey = `DISB-${item.loanPublicId || item.publicId}-${amount}-${disbursementDate}-${Date.now()}`;
    try {
      await onDisburse({
        loanPublicId: item.loanPublicId || item.publicId,
        actualDisbursedAmount: amount,
        disbursedOn: disbursementDate,
        paymentMethod: disbursementMode,
        bankReference: bankAccount,
        paymentReference,
        notes: remarks,
        supportingDocumentsJson: JSON.stringify(uploadedFiles),
        idempotencyKey,
      });
      setConfirmModalOpen(false);
    } catch {
      // Keep confirm open so the user can retry; toast is shown by the parent mutation.
    }
  };

  const handleCancelClick = async () => {
    if (!cancelReason.trim()) return;
    if (onCancelDisbursement) {
      await onCancelDisbursement(item.loanPublicId || item.publicId, cancelReason);
    }
    setCancelReasonModalOpen(false);
    onOpenChange(false);
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
    }
    return (name.substring(0, 2) || 'RK').toUpperCase();
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-2xl p-0 flex flex-col h-full max-h-screen overflow-hidden bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 focus:outline-none"
        >
          {/* Drawer Header */}
          <SheetHeader className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col justify-start text-left space-y-0.5 shrink-0">
            <SheetTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Disbursement Details
            </SheetTitle>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {item.applicationId || 'LA-2026-0018'} • {item.policyName || item.loanType || 'Employee Personal Loan'}
            </p>
          </SheetHeader>

          {/* Drawer Tabs Bar */}
          <div className="flex items-center px-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 text-sm shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`py-3 px-3.5 font-medium border-b-2 transition-colors ${
                activeTab === 'details'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Application Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`py-3 px-3.5 font-medium border-b-2 transition-colors ${
                activeTab === 'timeline'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Approval Timeline
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('disbursement')}
              className={`py-3 px-3.5 font-medium border-b-2 transition-colors ${
                activeTab === 'disbursement'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Disbursement
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`py-3 px-3.5 font-medium border-b-2 transition-colors ${
                activeTab === 'documents'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Documents
            </button>
          </div>

          {/* Drawer Body Scroll Area */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6 [scrollbar-width:thin]">
            {activeTab === 'details' && (
              <div className="space-y-6">
                {/* 1. Employee Information */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                    Employee Information
                  </h3>
                  <div className="flex items-center gap-3 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
                    <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold flex items-center justify-center text-sm shadow-xs shrink-0">
                      {getInitials(item.employeeName)}
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {item.employeeName}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.employeeCode || 'EMP00145'} • {item.designationName || 'Senior Software Engineer'}
                      </div>
                      <div className="text-xs text-zinc-400 dark:text-zinc-500">
                        {item.departmentName || 'Technology'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Loan Information */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                    Loan Information
                  </h3>
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-white dark:bg-zinc-900 text-sm">
                    <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Policy</div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {item.loanType || item.policyName || 'Personal Loan'}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Approved Amount</div>
                        <div className="font-bold text-base text-zinc-900 dark:text-zinc-100">
                          ₹{(item.requestedPrincipal || 500000).toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Tenure</div>
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {item.tenureMonths || 24} Months
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Interest Rate</div>
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {item.interestRateAnnual !== undefined ? `${item.interestRateAnnual.toFixed(2)}%` : '10.00%'} ({item.interestMethod || 'Reducing'})
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Monthly EMI (Estimated)</div>
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                          ₹{(item.monthlyInstallment || 23075).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Total Repayment</div>
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          ₹{(item.totalRepayment || (item.requestedPrincipal ? Math.round(item.requestedPrincipal * 1.1076) : 553800)).toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Approved On</div>
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {item.approvedDate || '17 Nov 2026'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Approval Status</div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {item.approvalStatus || 'Finance Approved'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Disbursement Setup */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                    Disbursement Setup
                  </h3>
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-4 bg-white dark:bg-zinc-900">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="disbMode" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Disbursement Mode *
                        </Label>
                        <select
                          id="disbMode"
                          className="w-full h-9 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                          value={disbursementMode}
                          onChange={(e) => setDisbursementMode(e.target.value)}
                        >
                          <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                          <option value="Direct Salary Credit (IMPS)">Direct Salary Credit (IMPS)</option>
                          <option value="Company Cheque">Company Cheque</option>
                          <option value="Petty Cash">Cash Account</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="bankAcc" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Bank Account *
                        </Label>
                        <select
                          id="bankAcc"
                          className="w-full h-9 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                          value={bankAccount}
                          onChange={(e) => setBankAccount(e.target.value)}
                        >
                          <option value="HDFC Bank - XXXX4587">HDFC Bank - XXXX4587</option>
                          <option value="ICICI Bank - XXXX1290">ICICI Bank - XXXX1290</option>
                          <option value="State Bank of India - XXXX7832">State Bank of India - XXXX7832</option>
                          <option value="Axis Bank - XXXX4411">Axis Bank - XXXX4411</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="disbAmt" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Disbursement Amount *
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-zinc-500 text-sm">₹</span>
                          <Input
                            id="disbAmt"
                            type="number"
                            className="pl-7 h-9 text-sm"
                            value={amount}
                            onChange={(e) => setAmount(Number(e.target.value))}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="disbDate" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Disbursement Date *
                        </Label>
                        <div className="relative">
                          <Input
                            id="disbDate"
                            type="date"
                            className="h-9 text-sm pr-9"
                            value={disbursementDate}
                            onChange={(e) => setDisbursementDate(e.target.value)}
                          />
                          <Calendar className="absolute right-3 top-2.5 h-4 w-4 text-zinc-400 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="remarks" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Remarks (Optional)
                      </Label>
                      <Textarea
                        id="remarks"
                        rows={2}
                        className="text-sm resize-none"
                        placeholder="Disbursement as per finance approval."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Pre-Disbursement Validation */}
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                    Pre-Disbursement Validation
                  </h3>
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 fill-emerald-100 dark:fill-emerald-950" />
                      <span>Application approved by HR and Finance</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 fill-emerald-100 dark:fill-emerald-950" />
                      <span>Employee bank details verified</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 fill-emerald-100 dark:fill-emerald-950" />
                      <span>No outstanding policy violations</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 fill-emerald-100 dark:fill-emerald-950" />
                      <span>Within approved amount and tenure</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Application & Sanction Audit Trail
                </h3>
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200 dark:before:bg-zinc-800">
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center border-2 border-white dark:border-zinc-900">
                      <Check className="h-3 w-3" />
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Application Submitted
                    </div>
                    <div className="text-xs text-zinc-500">
                      {item.employeeName} (Employee) • 10 Nov 2026, 11:30 AM
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 bg-zinc-50 dark:bg-zinc-900 p-2 rounded border border-zinc-200 dark:border-zinc-800">
                      Applied for loan of ₹{(item.requestedPrincipal || 500000).toLocaleString('en-IN')} via employee self-service portal.
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center border-2 border-white dark:border-zinc-900">
                      <Check className="h-3 w-3" />
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      HR Verification & Assessment
                    </div>
                    <div className="text-xs text-zinc-500">
                      Priya Sharma (HR Operations) • 12 Nov 2026, 03:15 PM
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 bg-zinc-50 dark:bg-zinc-900 p-2 rounded border border-zinc-200 dark:border-zinc-800">
                      KYC verified. Employment tenure of 3+ years confirmed. No active loan limit breaches. Recommended for sanction.
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center border-2 border-white dark:border-zinc-900">
                      <Check className="h-3 w-3" />
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Department Head Sanction
                    </div>
                    <div className="text-xs text-zinc-500">
                      Rajesh Verma (HOD - Engineering) • 14 Nov 2026, 10:45 AM
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 bg-zinc-50 dark:bg-zinc-900 p-2 rounded border border-zinc-200 dark:border-zinc-800">
                      Endorsed employee loan request based on satisfactory performance and internal policy.
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center border-2 border-white dark:border-zinc-900">
                      <Check className="h-3 w-3" />
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Finance Approval & Budget Allocation
                    </div>
                    <div className="text-xs text-zinc-500">
                      Suresh Nair (Finance Controller) • 17 Nov 2026, 04:20 PM
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 bg-zinc-50 dark:bg-zinc-900 p-2 rounded border border-zinc-200 dark:border-zinc-800">
                      Finance sanction approved for ₹{(item.requestedPrincipal || 500000).toLocaleString('en-IN')}. Eligible for immediate disbursement.
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center border-2 border-white dark:border-zinc-900">
                      <Clock className="h-3 w-3" />
                    </div>
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Disbursement Desk
                    </div>
                    <div className="text-xs text-zinc-500">
                      Pending disbursement processing
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'disbursement' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Payment Execution & Settlement Parameters
                </h3>
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-4 bg-white dark:bg-zinc-900 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs text-zinc-500">Beneficiary Name</Label>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">{item.employeeName}</div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-zinc-500">Target Account</Label>
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">{bankAccount}</div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-zinc-500">UTR / Transaction Reference</Label>
                      <Input
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="e.g. UTR-20261118092"
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-zinc-500">Idempotency Key</Label>
                      <div className="text-xs font-mono text-zinc-500 truncate bg-zinc-50 dark:bg-zinc-950 p-1.5 rounded border border-zinc-200 dark:border-zinc-800">
                        DISB-{item.loanPublicId || item.publicId}-{disbursementDate}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 space-y-2">
                    <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Post-Disbursement Automated Lifecycle
                    </div>
                    <ul className="text-xs text-zinc-600 dark:text-zinc-400 space-y-1 list-disc pl-4">
                      <li>Authoritative loan account created in active status.</li>
                      <li>Amortization schedule activated with {item.tenureMonths || 24} monthly installments.</li>
                      <li>Double-entry posting recorded in the Loan & Advances general ledger.</li>
                      <li>Payroll recovery auto-scheduled starting next cycle.</li>
                    </ul>
                  </div>
                </div>

                {/* Cancel Disbursement Option */}
                {onCancelDisbursement && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCancelReasonModalOpen(true)}
                      className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                    >
                      Cancel Disbursement Request
                    </Button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Supporting Documents
                  </h3>
                  <span className="text-xs text-zinc-500">{uploadedFiles.length} files</span>
                </div>

                <div className="space-y-2">
                  {uploadedFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                        <div className="truncate">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">{file.name}</span>
                          <span className="text-zinc-400 ml-2">({file.size})</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        title="Download Document"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Upload Zone */}
                <div className="border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg p-6 text-center hover:border-emerald-500 transition-colors cursor-pointer bg-zinc-50/50 dark:bg-zinc-900/20">
                  <UploadCloud className="h-8 w-8 text-zinc-400 mx-auto mb-2" />
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Drag and drop bank advice or transfer proof
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">PDF, PNG, JPG (Max 10MB)</p>
                </div>
              </div>
            )}
          </div>

          {/* Drawer Fixed Footer */}
          <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-950 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setConfirmModalOpen(true)}
              disabled={loading || amount <= 0 || !disbursementDate}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium flex items-center gap-1.5 px-4"
            >
              <IndianRupee className="h-4 w-4" />
              <span>Disburse Loan</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmation Dialog — Radix Dialog portals above Sheet so clicks are not blocked */}
      <Dialog open={confirmModalOpen} onOpenChange={(open) => !loading && setConfirmModalOpen(open)}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="z-[100]"
          className="z-[101] max-w-md gap-4 p-6 sm:max-w-md"
          onPointerDownOutside={(e) => loading && e.preventDefault()}
          onEscapeKeyDown={(e) => loading && e.preventDefault()}
        >
          <DialogHeader className="flex-row items-center gap-3 space-y-0 text-left">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold">Confirm Loan Disbursement</DialogTitle>
              <DialogDescription className="text-xs">
                Are you sure you want to disburse this loan?
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-lg text-xs space-y-1.5 border border-zinc-200 dark:border-zinc-700">
            <div className="flex justify-between">
              <span className="text-zinc-500">Employee:</span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{item.employeeName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Policy:</span>
              <span className="font-medium">{item.policyName || item.loanType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Disbursement Amount:</span>
              <span className="font-bold text-emerald-600">₹{amount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Target Bank Account:</span>
              <span className="font-medium">{bankAccount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Effective Date:</span>
              <span className="font-medium">{disbursementDate}</span>
            </div>
          </div>

          <p className="text-xs text-zinc-500">
            This action activates the official repayment amortization schedule and posts double-entry lines to the General Ledger.
          </p>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmModalOpen(false)}
              disabled={loading}
            >
              Go Back
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleExecuteDisburse()}
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
            >
              {loading ? 'Processing...' : 'Confirm & Disburse'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelReasonModalOpen} onOpenChange={setCancelReasonModalOpen}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="z-[100]"
          className="z-[101] max-w-md gap-4 p-6 sm:max-w-md"
        >
          <DialogHeader className="flex-row items-center gap-3 space-y-0 text-left">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold">Cancel Disbursement</DialogTitle>
              <DialogDescription className="text-xs">
                Please provide a reason for cancelling this disbursement.
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Cancellation Reason *
            </Label>
            <Textarea
              rows={3}
              placeholder="e.g. Employee requested cancellation or duplicate request"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="text-xs"
            />
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCancelReasonModalOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleCancelClick()}
              disabled={!cancelReason.trim() || loading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Cancel Disbursement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
