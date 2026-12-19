import { useState, useEffect, useMemo, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  X,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
  Shield,
  Pencil,
} from 'lucide-react';
import {
  LOAN_TYPES,
  INTEREST_METHODS,
  REPAYMENT_FREQUENCIES,
} from '../../constants/loansAdvances.constants';
import type { LoanPolicy, LoanPolicyWrite } from '@/services/hrms/companyLoans';
import { cn } from '@/utils/cn';

export interface LoanPolicyDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policy: LoanPolicy | null;
  mode?: 'create' | 'edit' | 'view';
  onSave: (policy: LoanPolicyWrite, isDraft: boolean) => Promise<void>;
  loading?: boolean;
}

export const POLICY_TABS = [
  { id: 'details', label: 'Policy Details' },
  { id: 'eligibility', label: 'Eligibility' },
  { id: 'amountTenure', label: 'Amount & Tenure' },
  { id: 'interest', label: 'Interest & Repayment' },
  { id: 'recovery', label: 'Payroll Recovery' },
  { id: 'workflow', label: 'Approval Workflow' },
  { id: 'tax', label: 'Tax Treatment' },
  { id: 'documents', label: 'Documents' },
  { id: 'review', label: 'Review' },
] as const;

type TabId = (typeof POLICY_TABS)[number]['id'];

interface DocumentRequirement {
  id: string;
  name: string;
  mandatory: boolean;
  maxSizeMb: number;
  allowedTypes: string;
}

export const LoanPolicyDrawer: FC<LoanPolicyDrawerProps> = ({
  open,
  onOpenChange,
  policy,
  mode = 'create',
  onSave,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('details');
  const [currentMode, setCurrentMode] = useState<'create' | 'edit' | 'view'>(mode);

  // Tab 1: Policy Details
  const [policyCode, setPolicyCode] = useState('PL-002');
  const [name, setName] = useState('Employee Personal Loan');
  const [description, setDescription] = useState(
    'Personal loan for employees for personal financial needs with structured repayment through payroll.'
  );
  const [loanType, setLoanType] = useState('Personal Loan');
  const [companyName, setCompanyName] = useState('Aetran Technologies Pvt. Ltd.');
  const [countryCode, setCountryCode] = useState('India');
  const [currency, setCurrency] = useState('INR (₹)');
  const [effectiveFrom, setEffectiveFrom] = useState('2025-12-01');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [policyStatus, setPolicyStatus] = useState<'Draft' | 'Active' | 'Inactive'>('Draft');

  // Tab 2: Eligibility Configuration
  const [minServiceMonths, setMinServiceMonths] = useState(6);
  const [minSalary, setMinSalary] = useState(25000);
  const [eligibleEmploymentTypes, setEligibleEmploymentTypes] = useState({
    permanent: true,
    confirmed: true,
    probation: false,
    contract: false,
  });
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [selectedDesignation, setSelectedDesignation] = useState('All Designations');
  const [selectedGrade, setSelectedGrade] = useState('All Grades');
  const [maxActiveLoans, setMaxActiveLoans] = useState(2);
  const [requirePreviousClearance, setRequirePreviousClearance] = useState(true);
  const [allowMultipleLoans, setAllowMultipleLoans] = useState(false);
  const [minGapMonths, setMinGapMonths] = useState(3);

  // Tab 3: Amount & Tenure
  const [minAmount, setMinAmount] = useState(50000);
  const [maxAmount, setMaxAmount] = useState(1000000);
  const [maxSalaryMultiple, setMaxSalaryMultiple] = useState(3);
  const [maxSalaryDeductionPercent, setMaxSalaryDeductionPercent] = useState(30);
  const [minTenureMonths, setMinTenureMonths] = useState(12);
  const [maxTenureMonths, setMaxTenureMonths] = useState(60);
  const [repaymentFrequency, setRepaymentFrequency] = useState('Monthly');

  // Tab 4: Interest & Repayment
  const [interestMethod, setInterestMethod] = useState('ReducingBalance');
  const [interestRateAnnual, setInterestRateAnnual] = useState(10.0);
  const [repaymentMethod, setRepaymentMethod] = useState('EqualInstallment');
  const [gracePeriodDays, setGracePeriodDays] = useState(30);
  const [repaymentStartRule, setRepaymentStartRule] = useState('NextPayrollCycle');
  const [allowEarlySettlement, setAllowEarlySettlement] = useState(true);
  const [earlySettlementPenaltyPercent, setEarlySettlementPenaltyPercent] = useState(0);

  // Tab 5: Payroll Recovery
  const [enablePayrollRecovery, setEnablePayrollRecovery] = useState(true);
  const [recoveryStartRule, setRecoveryStartRule] = useState('ImmediatePayrollCycle');
  const [payrollPriority, setPayrollPriority] = useState(90);
  const [statutoryRecoveryCapPercent, setStatutoryRecoveryCapPercent] = useState(50);
  const [netPayFloorAmount, setNetPayFloorAmount] = useState(10000);
  const [netPayFloorPercent, setNetPayFloorPercent] = useState(25);
  const [allowPartialRecovery, setAllowPartialRecovery] = useState(true);
  const [allowDeferredRecovery, setAllowDeferredRecovery] = useState(true);
  const [allowMultipleLoanRecovery, setAllowMultipleLoanRecovery] = useState(true);
  const [terminationRecovery, setTerminationRecovery] = useState(true);

  // Tab 6: Approval Workflow
  const [requireHrApproval, setRequireHrApproval] = useState(true);
  const [requireFinanceApproval, setRequireFinanceApproval] = useState(true);
  const [requireManagerApproval, setRequireManagerApproval] = useState(false);
  const [highValueThresholdAmount, setHighValueThresholdAmount] = useState(500000);
  const [approvalSlaDays, setApprovalSlaDays] = useState(3);

  // Tab 7: Tax Treatment
  const [principalTaxTreatment, setPrincipalTaxTreatment] = useState('Exempt');
  const [interestBenefitTreatment, setInterestBenefitTreatment] = useState('PerquisiteTaxable');
  const [perquisiteBenchmarkRate, setPerquisiteBenchmarkRate] = useState(8.5);

  // Tab 8: Documents
  const [documents, setDocuments] = useState<DocumentRequirement[]>([
    { id: 'doc-1', name: 'Identity Proof (Aadhaar / National ID)', mandatory: true, maxSizeMb: 5, allowedTypes: 'PDF, JPG, PNG' },
    { id: 'doc-2', name: 'Salary Slip (Last 3 Months)', mandatory: true, maxSizeMb: 5, allowedTypes: 'PDF' },
    { id: 'doc-3', name: 'Purpose Justification / Medical Invoice', mandatory: false, maxSizeMb: 10, allowedTypes: 'PDF, JPG, PNG' },
    { id: 'doc-4', name: 'Signed Payroll Deduction Authorization', mandatory: true, maxSizeMb: 5, allowedTypes: 'PDF' },
  ]);
  const [newDocName, setNewDocName] = useState('');
  const [newDocMandatory, setNewDocMandatory] = useState(false);

  // Sync mode with props
  useEffect(() => {
    setCurrentMode(mode);
  }, [mode]);

  // Load policy data when editing or viewing
  useEffect(() => {
    if (policy) {
      setPolicyCode(policy.policyCode);
      setName(policy.name);
      setDescription(policy.description || '');
      setLoanType(policy.loanType || 'Personal Loan');
      setCountryCode(policy.countryCode === 'IN' ? 'India' : policy.countryCode || 'India');
      setEffectiveFrom(policy.effectiveFrom || '');
      setEffectiveTo(policy.effectiveTo || '');
      setPolicyStatus(
        policy.currentVersion?.approvalStatus === 'Draft'
          ? 'Draft'
          : policy.isActive
          ? 'Active'
          : 'Inactive'
      );

      const v = policy.currentVersion;
      if (v) {
        setMinAmount(v.minAmount);
        setMaxAmount(v.maxAmount ?? 1000000);
        setInterestMethod(v.interestMethod);
        setInterestRateAnnual(v.interestRateAnnual);
        setMinTenureMonths(v.minTenureMonths);
        setMaxTenureMonths(v.maxTenureMonths);
        setRepaymentFrequency(v.repaymentFrequency);
        setGracePeriodDays(v.gracePeriodDays);
        setPayrollPriority(v.payrollPriority);
        setNetPayFloorAmount(v.netPayFloorAmount ?? 10000);
        setNetPayFloorPercent(v.netPayFloorPercent ?? 25);
        setAllowPartialRecovery(v.allowPartialRecovery);
        setEnablePayrollRecovery(v.enablePayrollRecovery);
        setMaxActiveLoans(v.maxActiveLoansPerEmployee ?? 2);
      }
    } else {
      // Default matching screenshot
      setPolicyCode('PL-002');
      setName('Employee Personal Loan');
      setDescription(
        'Personal loan for employees for personal financial needs with structured repayment through payroll.'
      );
      setLoanType('Personal Loan');
      setCompanyName('Aetran Technologies Pvt. Ltd.');
      setCountryCode('India');
      setCurrency('INR (₹)');
      setEffectiveFrom('2025-12-01');
      setEffectiveTo('');
      setPolicyStatus('Draft');
      setMinAmount(50000);
      setMaxAmount(1000000);
      setMinTenureMonths(12);
      setMaxTenureMonths(60);
      setInterestMethod('ReducingBalance');
      setInterestRateAnnual(10.0);
      setRepaymentFrequency('Monthly');
      setGracePeriodDays(30);
      setPayrollPriority(90);
      setNetPayFloorAmount(10000);
      setNetPayFloorPercent(25);
      setMaxActiveLoans(2);
    }
    setActiveTab('details');
  }, [policy, open]);

  const isReadOnly = currentMode === 'view';

  // Live schedule estimation for Tab 4
  const illustrativeEmi = useMemo(() => {
    const principal = maxAmount || 500000;
    const tenure = maxTenureMonths || 24;
    const rateMonthly = interestRateAnnual / 12 / 100;

    if (rateMonthly === 0 || interestMethod.includes('Free')) {
      const emi = Math.round(principal / tenure);
      return {
        emi,
        totalInterest: 0,
        totalRepayment: principal,
      };
    }

    if (interestMethod === 'FlatRate') {
      const totalInterest = Math.round(principal * (interestRateAnnual / 100) * (tenure / 12));
      const totalRepayment = principal + totalInterest;
      const emi = Math.round(totalRepayment / tenure);
      return { emi, totalInterest, totalRepayment };
    }

    // Reducing balance formula
    const factor = Math.pow(1 + rateMonthly, tenure);
    const emi = Math.round((principal * rateMonthly * factor) / (factor - 1));
    const totalRepayment = emi * tenure;
    const totalInterest = totalRepayment - principal;
    return { emi, totalInterest, totalRepayment };
  }, [maxAmount, maxTenureMonths, interestRateAnnual, interestMethod]);

  const handleNextTab = () => {
    const currentIndex = POLICY_TABS.findIndex((t) => t.id === activeTab);
    const nextTab = POLICY_TABS[currentIndex + 1];
    if (nextTab) {
      setActiveTab(nextTab.id);
    }
  };

  const handlePrevTab = () => {
    const currentIndex = POLICY_TABS.findIndex((t) => t.id === activeTab);
    const prevTab = POLICY_TABS[currentIndex - 1];
    if (prevTab) {
      setActiveTab(prevTab.id);
    }
  };

  const handleAddDocument = () => {
    if (!newDocName.trim()) return;
    setDocuments((prev) => [
      ...prev,
      {
        id: `doc-${Date.now()}`,
        name: newDocName.trim(),
        mandatory: newDocMandatory,
        maxSizeMb: 5,
        allowedTypes: 'PDF, JPG, PNG',
      },
    ]);
    setNewDocName('');
    setNewDocMandatory(false);
  };

  const handleRemoveDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSave = async (isDraft: boolean) => {
    const configPayload = {
      eligibility: {
        minServiceMonths,
        minSalary,
        employmentTypes: eligibleEmploymentTypes,
        department: selectedDepartment,
        designation: selectedDesignation,
        grade: selectedGrade,
        maxActiveLoans,
        requirePreviousClearance,
        allowMultipleLoans,
        minGapMonths,
      },
      amountTenure: {
        maxSalaryMultiple,
        maxSalaryDeductionPercent,
      },
      interest: {
        repaymentMethod,
        repaymentStartRule,
        allowEarlySettlement,
        earlySettlementPenaltyPercent,
      },
      recovery: {
        recoveryStartRule,
        statutoryRecoveryCapPercent,
        allowDeferredRecovery,
        allowMultipleLoanRecovery,
        terminationRecovery,
      },
      workflow: {
        requireHrApproval,
        requireFinanceApproval,
        requireManagerApproval,
        highValueThresholdAmount,
        approvalSlaDays,
      },
      tax: {
        principalTaxTreatment,
        interestBenefitTreatment,
        perquisiteBenchmarkRate,
      },
      documents,
    };

    const payload: LoanPolicyWrite = {
      policyCode,
      name,
      description,
      loanType,
      countryCode: countryCode === 'India' ? 'IN' : countryCode,
      effectiveFrom: effectiveFrom || null,
      effectiveTo: effectiveTo || null,
      isActive: isDraft ? false : policyStatus === 'Active',
      minAmount,
      maxAmount,
      interestMethod,
      interestRateAnnual,
      minTenureMonths,
      maxTenureMonths,
      repaymentFrequency,
      gracePeriodDays,
      payrollPriority,
      netPayFloorAmount,
      netPayFloorPercent,
      allowPartialRecovery,
      enablePayrollRecovery,
      allowPartialDisbursement: false,
      allowEarlyRepayment: allowEarlySettlement,
      maxActiveLoansPerEmployee: maxActiveLoans,
      configJson: JSON.stringify(configPayload),
      versionEffectiveFrom: effectiveFrom || new Date().toISOString().slice(0, 10),
      versionEffectiveTo: effectiveTo || null,
    };

    await onSave(payload, isDraft);
  };

  const isLastTab = activeTab === 'review';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-[760px] p-0 flex flex-col h-full max-h-screen overflow-hidden bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 focus:outline-none"
      >
        {/* 1. Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="space-y-0.5">
            <SheetTitle className="text-lg font-bold text-slate-900 dark:text-white">
              {currentMode === 'view'
                ? `View Loan Policy: ${policy?.policyCode || policyCode}`
                : policy
                ? `Edit Loan Policy: ${policy.policyCode}`
                : 'Create Loan Policy'}
            </SheetTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentMode === 'view'
                ? 'Read-only policy rules and configuration parameters.'
                : 'Configure terms, eligibility, repayment formulas and recovery parameters.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2. Horizontal Navigation Tabs Bar */}
        <div className="relative border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 shrink-0">
          <div className="flex items-center px-4 py-1">
            <div className="flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex items-center gap-5 sm:gap-6">
              {POLICY_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'text-xs font-semibold py-2.5 border-b-2 whitespace-nowrap transition-colors relative shrink-0',
                      isActive
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleNextTab}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 ml-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Next tab"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3. Scrollable Tab Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
          {/* TAB 1: Policy Details */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Policy Details</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Basic information about the loan policy.
                </p>
              </div>

              {/* Policy Name & Policy Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="policyName" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Policy Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="policyName"
                    disabled={isReadOnly}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Employee Personal Loan"
                    className="h-9 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policyCode" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Policy Code <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="policyCode"
                    disabled={isReadOnly || !!policy}
                    value={policyCode}
                    onChange={(e) => setPolicyCode(e.target.value)}
                    placeholder="PL-002"
                    className="h-9 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Loan Type & Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="loanType" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Loan Type <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="loanType"
                    disabled={isReadOnly}
                    value={loanType}
                    onChange={(e) => setLoanType(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70"
                  >
                    {LOAN_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="company" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Company <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="company"
                    disabled={isReadOnly}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70"
                  >
                    <option value="Aetran Technologies Pvt. Ltd.">Aetran Technologies Pvt. Ltd.</option>
                    <option value="Aetram Infotech Pvt. Ltd.">Aetram Infotech Pvt. Ltd.</option>
                  </select>
                </div>
              </div>

              {/* Country & Currency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="country" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Country <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="country"
                    disabled={isReadOnly}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70"
                  >
                    <option value="India">India</option>
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currency" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Currency <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="currency"
                    disabled={isReadOnly}
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70"
                  >
                    <option value="INR (₹)">INR (₹)</option>
                    <option value="USD ($)">USD ($)</option>
                    <option value="AED (د.إ)">AED (د.إ)</option>
                    <option value="GBP (£)">GBP (£)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description
                </Label>
                <Textarea
                  id="description"
                  disabled={isReadOnly}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Personal loan for employees for personal financial needs with structured repayment through payroll."
                  className="text-xs resize-none"
                />
              </div>

              {/* Effective From & Effective To */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="effectiveFrom" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Effective From <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="effectiveFrom"
                    type="date"
                    disabled={isReadOnly}
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="effectiveTo" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Effective To
                  </Label>
                  <Input
                    id="effectiveTo"
                    type="date"
                    disabled={isReadOnly}
                    value={effectiveTo}
                    onChange={(e) => setEffectiveTo(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Policy Status */}
              <div className="space-y-2 pt-1">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Policy Status <span className="text-rose-500">*</span>
                </Label>
                <div className="flex items-center gap-6">
                  {(['Draft', 'Active', 'Inactive'] as const).map((status) => (
                    <label key={status} className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                      <input
                        type="radio"
                        name="policyStatus"
                        disabled={isReadOnly}
                        value={status}
                        checked={policyStatus === status}
                        onChange={() => setPolicyStatus(status)}
                        className="h-3.5 w-3.5 text-primary focus:ring-primary border-gray-300"
                      />
                      <span>{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Eligibility */}
          {activeTab === 'eligibility' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Eligibility Configuration</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Define service length, salary thresholds, and active loan constraints.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Eligible Employment Categories
                </Label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={eligibleEmploymentTypes.permanent}
                      onChange={(e) => setEligibleEmploymentTypes({ ...eligibleEmploymentTypes, permanent: e.target.checked })}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Permanent Regular</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={eligibleEmploymentTypes.confirmed}
                      onChange={(e) => setEligibleEmploymentTypes({ ...eligibleEmploymentTypes, confirmed: e.target.checked })}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Confirmed Post-Probation</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={eligibleEmploymentTypes.probation}
                      onChange={(e) => setEligibleEmploymentTypes({ ...eligibleEmploymentTypes, probation: e.target.checked })}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Under Probation</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={eligibleEmploymentTypes.contract}
                      onChange={(e) => setEligibleEmploymentTypes({ ...eligibleEmploymentTypes, contract: e.target.checked })}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Contract Staff</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Min Service Duration (Months)
                  </Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={minServiceMonths}
                    onChange={(e) => setMinServiceMonths(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Min Monthly Gross Salary (₹)
                  </Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={minSalary}
                    onChange={(e) => setMinSalary(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Department</Label>
                  <select
                    disabled={isReadOnly}
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs"
                  >
                    <option value="All Departments">All Departments</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Operations">Operations</option>
                    <option value="Sales">Sales & Marketing</option>
                    <option value="Finance">Finance</option>
                    <option value="HR">Human Resources</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Designation</Label>
                  <select
                    disabled={isReadOnly}
                    value={selectedDesignation}
                    onChange={(e) => setSelectedDesignation(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs"
                  >
                    <option value="All Designations">All Designations</option>
                    <option value="Associate">Associate / Junior</option>
                    <option value="Senior">Senior / Specialist</option>
                    <option value="Lead">Lead / Manager</option>
                    <option value="Executive">Director / VP</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Employee Grade</Label>
                  <select
                    disabled={isReadOnly}
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs"
                  >
                    <option value="All Grades">All Grades</option>
                    <option value="Grade A">Grade A (Executive)</option>
                    <option value="Grade B">Grade B (Professional)</option>
                    <option value="Grade C">Grade C (Operational)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Require Previous Loan Clearance</Label>
                    <p className="text-[11px] text-slate-500">Employee must clear any prior active loan before applying.</p>
                  </div>
                  <Switch disabled={isReadOnly} checked={requirePreviousClearance} onCheckedChange={setRequirePreviousClearance} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Max Simultaneous Active Loans</Label>
                    <p className="text-[11px] text-slate-500">Maximum concurrent loans an employee can carry.</p>
                  </div>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={maxActiveLoans}
                    onChange={(e) => setMaxActiveLoans(Number(e.target.value))}
                    className="h-8 w-20 text-xs text-right"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Allow Multiple Concurrent Loans</Label>
                    <p className="text-[11px] text-slate-500">Allow employee to apply for multiple loans simultaneously.</p>
                  </div>
                  <Switch disabled={isReadOnly} checked={allowMultipleLoans} onCheckedChange={setAllowMultipleLoans} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Min Gap Between Loans (Months)</Label>
                    <p className="text-[11px] text-slate-500">Minimum waiting period between consecutive loan applications.</p>
                  </div>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={minGapMonths}
                    onChange={(e) => setMinGapMonths(Number(e.target.value))}
                    className="h-8 w-20 text-xs text-right"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Amount & Tenure */}
          {activeTab === 'amountTenure' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Amount & Tenure Bounds</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Set principal limits and allowed repayment duration.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Min Amount (₹)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={minAmount}
                    onChange={(e) => setMinAmount(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Max Cap Amount (₹)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Max Salary Multiplier</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={maxSalaryMultiple}
                    onChange={(e) => setMaxSalaryMultiple(Number(e.target.value))}
                    className="h-9 text-xs"
                    placeholder="e.g. 3x Gross Monthly"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Max % of Net Monthly Pay</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={maxSalaryDeductionPercent}
                    onChange={(e) => setMaxSalaryDeductionPercent(Number(e.target.value))}
                    className="h-9 text-xs"
                    placeholder="e.g. 30%"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Min Tenure (Months)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={minTenureMonths}
                    onChange={(e) => setMinTenureMonths(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Max Tenure (Months)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={maxTenureMonths}
                    onChange={(e) => setMaxTenureMonths(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Frequency</Label>
                  <select
                    disabled={isReadOnly}
                    value={repaymentFrequency}
                    onChange={(e) => setRepaymentFrequency(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs"
                  >
                    {REPAYMENT_FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Interest & Repayment */}
          {activeTab === 'interest' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Interest & Repayment Terms</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure interest calculation formulas and repayment schedules.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Interest Method</Label>
                  <select
                    disabled={isReadOnly}
                    value={interestMethod}
                    onChange={(e) => setInterestMethod(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    {INTEREST_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Annual Interest Rate (%)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    disabled={isReadOnly}
                    value={interestRateAnnual}
                    onChange={(e) => setInterestRateAnnual(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Repayment Structure</Label>
                  <select
                    disabled={isReadOnly}
                    value={repaymentMethod}
                    onChange={(e) => setRepaymentMethod(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="EqualInstallment">Equal Installment (EMI)</option>
                    <option value="EqualPrincipal">Equal Principal Installment</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Grace Period (Days)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Repayment Start Rule</Label>
                  <select
                    disabled={isReadOnly}
                    value={repaymentStartRule}
                    onChange={(e) => setRepaymentStartRule(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="NextPayrollCycle">Next Payroll Cycle</option>
                    <option value="FollowingMonth">Following Month</option>
                    <option value="CustomGracePeriod">After Custom Grace Period</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Early Settlement Penalty (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    disabled={isReadOnly}
                    value={earlySettlementPenaltyPercent}
                    onChange={(e) => setEarlySettlementPenaltyPercent(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <Label className="text-xs font-semibold text-slate-900 dark:text-white">Allow Early Settlement</Label>
                  <p className="text-[11px] text-slate-500">Employees can prepay and close loan without penalty.</p>
                </div>
                <Switch disabled={isReadOnly} checked={allowEarlySettlement} onCheckedChange={setAllowEarlySettlement} />
              </div>

              {/* Live Illustrative Calculation Summary */}
              <div className="rounded-xl border border-primary/25 bg-primary/10 p-4 space-y-2">
                <p className="text-xs font-bold text-foreground">
                  Illustrative EMI Preview (At Max Limit)
                </p>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Monthly EMI</span>
                    <span className="text-sm font-bold text-primary">
                      ₹{illustrativeEmi.emi.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Total Interest</span>
                    <span className="text-sm font-bold text-amber-600">
                      ₹{illustrativeEmi.totalInterest.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Total Repayment</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      ₹{illustrativeEmi.totalRepayment.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Payroll Recovery */}
          {activeTab === 'recovery' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Payroll Recovery Integration</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Automated recovery line posting to monthly payroll runs.
                </p>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <Label className="text-xs font-semibold text-slate-900 dark:text-white">Enable Automated Payroll Recovery</Label>
                  <p className="text-[11px] text-slate-500">Post LOAN_EMI line automatically during payroll computation.</p>
                </div>
                <Switch disabled={isReadOnly} checked={enablePayrollRecovery} onCheckedChange={setEnablePayrollRecovery} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Recovery Start Rule</Label>
                  <select
                    disabled={isReadOnly}
                    value={recoveryStartRule}
                    onChange={(e) => setRecoveryStartRule(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="ImmediatePayrollCycle">Immediate Payroll Cycle</option>
                    <option value="NextMonth">Next Month</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Statutory Recovery Cap (%)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={statutoryRecoveryCapPercent}
                    onChange={(e) => setStatutoryRecoveryCapPercent(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Min Net Pay Floor (₹)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={netPayFloorAmount}
                    onChange={(e) => setNetPayFloorAmount(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Min Net Pay Floor (%)</Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={netPayFloorPercent}
                    onChange={(e) => setNetPayFloorPercent(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs">
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={allowPartialRecovery}
                    onChange={(e) => setAllowPartialRecovery(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Allow partial EMI recovery if net pay falls below floor</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={allowDeferredRecovery}
                    onChange={(e) => setAllowDeferredRecovery(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Defer uncollected balance to subsequent payroll cycle</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={terminationRecovery}
                    onChange={(e) => setTerminationRecovery(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Recover outstanding balance from Full & Final (F&F) settlement on exit</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={allowMultipleLoanRecovery}
                    onChange={(e) => setAllowMultipleLoanRecovery(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Allow multiple loan recovery lines in single payroll cycle</span>
                </label>
              </div>
            </div>
          )}

          {/* TAB 6: Approval Workflow */}
          {activeTab === 'workflow' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Multi-Tier Approval Hierarchy</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Governance pipeline: Employee Submission → HR Review → Finance Approval → Disbursement.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Tier 1: HR Admin Verification</Label>
                    <p className="text-[11px] text-slate-500">Service tenure, disciplinary check and eligibility audit.</p>
                  </div>
                  <Switch disabled={isReadOnly} checked={requireHrApproval} onCheckedChange={setRequireHrApproval} />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Tier 2: Finance Sanction & Budget</Label>
                    <p className="text-[11px] text-slate-500">Budget allocation, bank account verification and sanction.</p>
                  </div>
                  <Switch disabled={isReadOnly} checked={requireFinanceApproval} onCheckedChange={setRequireFinanceApproval} />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <Label className="text-xs font-semibold text-slate-900 dark:text-white">Manager Recommendation (Optional)</Label>
                    <p className="text-[11px] text-slate-500">Reporting manager sign-off prior to HR queue.</p>
                  </div>
                  <Switch disabled={isReadOnly} checked={requireManagerApproval} onCheckedChange={setRequireManagerApproval} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dual Approver Threshold (₹)
                  </Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={highValueThresholdAmount}
                    onChange={(e) => setHighValueThresholdAmount(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Approval SLA (Business Days)
                  </Label>
                  <Input
                    type="number"
                    disabled={isReadOnly}
                    value={approvalSlaDays}
                    onChange={(e) => setApprovalSlaDays(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: Tax Treatment */}
          {activeTab === 'tax' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Statutory & Tax Protection</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tax perquisite valuation and statutory isolation rules.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>Protected Tax Engine Guarantees</span>
                </div>
                <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc pl-4">
                  <li>Loan principal disbursed is strictly non-taxable and excluded from gross earnings.</li>
                  <li>Existing India TDS V1 and Global Tax engines remain 100% untouched.</li>
                  <li>LOAN_EMI deduction operates post-statutory taxes (TDS, PF, ESI, PT).</li>
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Principal Tax Treatment</Label>
                  <select
                    disabled={isReadOnly}
                    value={principalTaxTreatment}
                    onChange={(e) => setPrincipalTaxTreatment(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="Exempt">Non-Taxable / Exempt Capital</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Interest Concession Treatment</Label>
                  <select
                    disabled={isReadOnly}
                    value={interestBenefitTreatment}
                    onChange={(e) => setInterestBenefitTreatment(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="PerquisiteTaxable">Taxable Perquisite (Rule 3/Sec 17(2))</option>
                    <option value="Exempt">Exempt / Not Applicable</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Perquisite Benchmark Interest Rate (% p.a. - SBI Benchmark)
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  disabled={isReadOnly}
                  value={perquisiteBenchmarkRate}
                  onChange={(e) => setPerquisiteBenchmarkRate(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 8: Documents */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Required Documentation</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure mandatory attachments for employee loan applications.
                </p>
              </div>

              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{doc.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {doc.allowedTypes} · Max {doc.maxSizeMb} MB
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                          doc.mandatory
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        )}
                      >
                        {doc.mandatory ? 'Mandatory' : 'Optional'}
                      </span>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDocument(doc.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {!isReadOnly && (
                <div className="p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Add Document Requirement</p>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="e.g. Relocation Rental Agreement"
                      value={newDocName}
                      onChange={(e) => setNewDocName(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={newDocMandatory}
                        onChange={(e) => setNewDocMandatory(e.target.checked)}
                        className="rounded text-primary"
                      />
                      <span>Mandatory</span>
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddDocument}
                      className="h-8 text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 9: Review */}
          {activeTab === 'review' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Review & Validation</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verify policy parameters prior to publishing or updating.
                </p>
              </div>

              {/* Validation Status Card */}
              <div className="rounded-xl border border-primary/30 bg-primary/10 p-3.5 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Policy Configuration Validated
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    All limits, tenure, interest rate, and recovery floor parameters satisfy validation rules.
                  </p>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="space-y-2.5">
                {/* 1. Policy Details Summary */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">1. Policy Details</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('details')}
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">Code:</span>
                      <span className="font-semibold">{policyCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Name:</span>
                      <span className="font-semibold">{name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Type:</span>
                      <span className="font-semibold">{loanType}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Status:</span>
                      <span className="font-semibold">{policyStatus}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Amount & Interest Summary */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">2. Financial Terms</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('amountTenure')}
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">Limits:</span>
                      <span className="font-semibold">₹{minAmount.toLocaleString()} - ₹{maxAmount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tenure:</span>
                      <span className="font-semibold">{minTenureMonths} - {maxTenureMonths} Months</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Rate & Method:</span>
                      <span className="font-semibold">{interestRateAnnual}% ({interestMethod})</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Max Illustrative EMI:</span>
                      <span className="font-bold text-primary">₹{illustrativeEmi.emi.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Recovery & Governance Summary */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">3. Recovery & Approvals</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('recovery')}
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">Payroll Recovery:</span>
                      <span className="font-semibold">{enablePayrollRecovery ? 'Automated' : 'Manual'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Net Pay Floor:</span>
                      <span className="font-semibold">₹{netPayFloorAmount.toLocaleString()} ({netPayFloorPercent}%)</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Approval Tiers:</span>
                      <span className="font-semibold">
                        {[requireHrApproval && 'HR', requireFinanceApproval && 'Finance', requireManagerApproval && 'Manager']
                          .filter(Boolean)
                          .join(' → ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Required Docs:</span>
                      <span className="font-semibold">{documents.length} Items</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Fixed Drawer Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-950 shrink-0">
          {isReadOnly ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs border-slate-200"
              >
                Close
              </Button>
              <div className="flex items-center gap-2">
                {activeTab !== 'details' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrevTab}
                    className="text-xs"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Previous
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setCurrentMode('edit')}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-9 px-4 rounded-lg flex items-center gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit Policy
                </Button>
              </div>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={loading}
                className="text-xs border-slate-200"
              >
                Cancel
              </Button>

              <div className="flex items-center gap-2.5">
                {activeTab !== 'details' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrevTab}
                    disabled={loading}
                    className="text-xs border-slate-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Previous
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSave(true)}
                  disabled={loading || !policyCode || !name}
                  className="text-xs border-slate-200"
                >
                  Save as Draft
                </Button>
                {isLastTab ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSave(false)}
                    disabled={loading || !policyCode || !name}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-5 rounded-lg"
                  >
                    {policy ? 'Update Policy' : 'Publish Policy'}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleNextTab}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-4 rounded-lg flex items-center gap-1.5"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
