import { useState, useEffect, useRef, type FC } from 'react';
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import {
  X,
  Paperclip,
  Trash2,
  UploadCloud,
  FileText as FileIcon,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import { LoanScheduleTable, type ScheduleRow } from '../LoanScheduleTable';
import {
  companyLoansApi,
  type EligiblePolicy,
  type LoanApplicationCreate,
} from '@/services/hrms/companyLoans';

interface LoanApplicationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policies: EligiblePolicy[];
  selectedPolicyId?: string | null;
  onSubmit: (application: LoanApplicationCreate, isDraft: boolean) => Promise<void>;
  loading?: boolean;
}

export const LoanApplicationDrawer: FC<LoanApplicationDrawerProps> = ({
  open,
  onOpenChange,
  policies,
  selectedPolicyId,
  onSubmit,
  loading = false,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [policyId, setPolicyId] = useState<string>('');
  const [amount, setAmount] = useState<number>(500000);
  const [tenure, setTenure] = useState<number>(24);
  const [purpose, setPurpose] = useState<string>('Personal Expenses');
  const [reason, setReason] = useState<string>('For home renovation and family expenses.');
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; size: string }>>([
    { name: 'Salary_Slip_Nov.pdf', size: 'PDF • 312 KB' },
  ]);
  const [consent, setConsent] = useState<boolean>(true);

  // Preview calculation state
  const [previewSchedule, setPreviewSchedule] = useState<ScheduleRow[]>([]);
  const [estimatedEmi, setEstimatedEmi] = useState<number>(23075);
  const [totalRepayment, setTotalRepayment] = useState<number>(553800);
  const [totalInterest, setTotalInterest] = useState<number>(53800);

  const selectedPolicy = policies.find((p) => p.publicId === policyId) ?? policies[0];

  useEffect(() => {
    if (selectedPolicyId) {
      setPolicyId(selectedPolicyId);
      const targetPolicy = policies.find((p) => p.publicId === selectedPolicyId);
      if (targetPolicy) {
        if (targetPolicy.policyCode === 'PL-001') {
          setAmount(500000);
          setTenure(24);
        } else if (targetPolicy.policyCode === 'ED-001') {
          setAmount(350000);
          setTenure(36);
        } else if (targetPolicy.policyCode === 'ML-001') {
          setAmount(200000);
          setTenure(12);
        } else if (targetPolicy.policyCode === 'RL-001') {
          setAmount(150000);
          setTenure(18);
        } else {
          setAmount(targetPolicy.minAmount || 50000);
          setTenure(targetPolicy.minTenureMonths || 12);
        }
      }
    } else if (policies.length > 0 && !policyId && policies[0]) {
      setPolicyId(policies[0].publicId);
    }
  }, [selectedPolicyId, policies]);

  // When opening drawer, reset to step 1
  useEffect(() => {
    if (open) {
      setCurrentStep(1);
    }
  }, [open]);

  // Update schedule preview when policy, amount, or tenure changes
  useEffect(() => {
    if (!selectedPolicy || amount <= 0 || tenure <= 0) return;

    let cancel = false;
    const fetchPreview = async () => {
      try {
        const res = await companyLoansApi.previewSchedule({
          principal: amount,
          tenureMonths: tenure,
          interestMethod: selectedPolicy.interestMethod,
          annualRatePercent: selectedPolicy.interestRateAnnual,
        });

        if (cancel) return;
        const lines = (res.lines || []) as ScheduleRow[];
        setPreviewSchedule(lines);
        const sumPrincipal = res.principalSum || amount;
        const sumInterest = lines.reduce((acc, row) => acc + (row.interestDue || 0), 0);
        setTotalRepayment(sumPrincipal + sumInterest);
        setTotalInterest(sumInterest);
        if (lines.length > 0 && lines[0]) {
          setEstimatedEmi(lines[0].totalDue ?? lines[0].principalDue + lines[0].interestDue);
        }
      } catch {
        // Fallback calculation if offline or mock handler fallback
        const rateMonthly = selectedPolicy.interestRateAnnual / 12 / 100;
        let emi = 0;
        if (rateMonthly === 0) {
          emi = Math.round(amount / tenure);
        } else {
          emi = Math.round(
            (amount * rateMonthly * Math.pow(1 + rateMonthly, tenure)) /
              (Math.pow(1 + rateMonthly, tenure) - 1),
          );
        }
        setEstimatedEmi(emi);
        const total = emi * tenure;
        setTotalRepayment(total);
        setTotalInterest(total - amount);
      }
    };

    fetchPreview();
    return () => {
      cancel = true;
    };
  }, [selectedPolicy, amount, tenure]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const newFiles = Array.from(e.target.files).map((f) => {
      const ext = f.name.split('.').pop()?.toUpperCase() || 'FILE';
      const kb = Math.max(1, Math.round(f.size / 1024));
      return {
        name: f.name,
        size: `${ext} • ${kb} KB`,
      };
    });
    setUploadedFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSimulateUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    } else {
      setUploadedFiles((prev) => [
        ...prev,
        {
          name: `Document_${prev.length + 1}.pdf`,
          size: 'PDF • 245 KB',
        },
      ]);
    }
  };

  const handleSubmit = async (isDraft: boolean) => {
    const payload: LoanApplicationCreate = {
      policyPublicId: policyId || selectedPolicy?.publicId || '',
      requestedAmount: amount,
      requestedTenureMonths: tenure,
      purpose,
      reason,
      supportingDocumentsJson:
        uploadedFiles.length > 0
          ? JSON.stringify(uploadedFiles.map((f) => ({ name: f.name, uploadedAt: new Date().toISOString() })))
          : null,
      employeeDeclaration: consent
        ? 'I hereby authorize recovery of monthly EMI from my salary as per policy rules.'
        : null,
      consent,
    };

    await onSubmit(payload, isDraft);
  };

  const minAmt = selectedPolicy?.minAmount ?? 50000;
  const maxAmt = selectedPolicy?.maxAmount ?? 1000000;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        // The header below has its own close button, lined up with the title.
        showCloseButton={false}
        className="w-full sm:max-w-xl md:max-w-2xl p-0 flex flex-col h-full max-h-screen overflow-hidden bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 focus:outline-none"
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Apply for Loan</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedPolicy ? `${selectedPolicy.name} (${selectedPolicy.policyCode})` : 'Employee Personal Loan (PL-001)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body Scroll Area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
          {currentStep === 1 ? (
            /* STEP 1: Application Details */
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Application Details</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Provide the loan request details.
                </p>
              </div>

              {/* Requested Amount */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="requestedAmount" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Requested Amount <span className="text-red-500">*</span>
                  </Label>
                  <span className="text-[11px] text-slate-400">
                    Policy Limit: ₹{minAmt.toLocaleString('en-IN')} - ₹{maxAmt.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-slate-500">₹</span>
                  <Input
                    id="requestedAmount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    min={minAmt}
                    max={maxAmt}
                    className="pl-7 text-sm font-semibold text-slate-900 dark:text-white bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  />
                </div>
              </div>

              {/* Tenure */}
              <div className="space-y-1.5">
                <Label htmlFor="tenureSelect" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tenure <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <select
                    id="tenureSelect"
                    value={tenure}
                    onChange={(e) => setTenure(Number(e.target.value))}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {[6, 12, 18, 24, 36, 48, 60]
                      .filter(
                        (m) =>
                          m >= (selectedPolicy?.minTenureMonths ?? 6) &&
                          m <= (selectedPolicy?.maxTenureMonths ?? 60),
                      )
                      .map((m) => (
                        <option key={m} value={m}>
                          {m} Months
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-3 h-4 w-4 pointer-events-none text-slate-400" />
                </div>
              </div>

              {/* Purpose of Loan */}
              <div className="space-y-1.5">
                <Label htmlFor="purposeSelect" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Purpose of Loan <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <select
                    id="purposeSelect"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="Personal Expenses">Personal Expenses</option>
                    <option value="Medical Emergency">Medical Emergency</option>
                    <option value="Home Renovation">Home Renovation</option>
                    <option value="Higher Education">Higher Education</option>
                    <option value="Vehicle Purchase">Vehicle Purchase</option>
                    <option value="Relocation & Settlement">Relocation & Settlement</option>
                    <option value="Family Financial Need">Family Financial Need</option>
                    <option value="Other">Other</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-3 h-4 w-4 pointer-events-none text-slate-400" />
                </div>
              </div>

              {/* Reason / Additional Details */}
              <div className="space-y-1.5">
                <Label htmlFor="reasonText" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Reason / Additional Details <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="reasonText"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide detailed justification or background..."
                  className="text-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 resize-none"
                />
              </div>

              {/* Supporting Documents Section */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Supporting Documents</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Upload required documents as per policy.
                </p>

                {/* Uploaded File Item */}
                {uploadedFiles.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                        <FileIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{file.name}</p>
                        <p className="text-[11px] text-slate-400">{file.size}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded-md transition-colors"
                      title="Remove document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleFilesChosen}
                />

                {/* Drag & Drop Area */}
                <div
                  onClick={handleSimulateUpload}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-5 text-center cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                >
                  <UploadCloud className="h-6 w-6 text-sky-500 mx-auto mb-1.5" />
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Drag & drop files here or click to upload
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">PDF, JPG, PNG (Max 5 MB each)</p>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: Repayment Preview */
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Repayment Preview</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Review calculated EMI, interest and monthly payroll deduction schedule.
                </p>
              </div>

              {/* 4 Metrics Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 text-center">
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">Monthly EMI</p>
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    ₹{estimatedEmi.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-3 text-center">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Total Principal</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    ₹{amount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-100 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 p-3 text-center">
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">Total Interest</p>
                  <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    ₹{totalInterest.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-3 text-center">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Total Repayment</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    ₹{totalRepayment.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Schedule Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Amortization Schedule</h4>
                  <span className="text-[11px] text-slate-400">
                    {tenure} Installments · {selectedPolicy?.interestRateAnnual ?? 10}% p.a.
                  </span>
                </div>
                <LoanScheduleTable schedule={previewSchedule} totalPrincipal={amount} />
              </div>

              {/* Consent Box */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="declarationConsent"
                    checked={consent}
                    onCheckedChange={(c) => setConsent(c === true)}
                    className="mt-0.5 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                  <div className="space-y-1 leading-none">
                    <Label
                      htmlFor="declarationConsent"
                      className="text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      Employee Payroll Deduction Authorization & Declaration
                    </Label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      I declare that the information provided is correct and understand that, if approved, the monthly
                      EMI of ₹{estimatedEmi.toLocaleString('en-IN')} will be recovered from my monthly salary via
                      payroll deduction.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-950 shrink-0">
          {currentStep === 1 ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={loading}
                className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setCurrentStep(2)}
                disabled={loading || amount <= 0 || tenure <= 0}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-4 rounded-lg flex items-center gap-1.5"
              >
                Next: Repayment Preview <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(1)}
                disabled={loading}
                className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmit(true)}
                  disabled={loading || amount <= 0}
                  className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs"
                >
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleSubmit(false)}
                  disabled={loading || amount <= 0 || !consent}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-4 rounded-lg flex items-center gap-1.5"
                >
                  Submit Application
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
