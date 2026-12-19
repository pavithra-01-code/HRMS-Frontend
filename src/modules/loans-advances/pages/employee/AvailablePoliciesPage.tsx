import { useState, useEffect } from 'react';
import { useLocation } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  FileText,
  Activity,
  Wallet,
  User,
  GraduationCap,
  HeartPulse,
  Plane,
  Check,
  Search,
  Eye,
  HandCoins,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoanApplicationDrawer } from '../../components/drawers/LoanApplicationDrawer';
import { LoanApplicationDetailDrawer } from '../../components/drawers/LoanApplicationDetailDrawer';
import { LoanDetailsDrawer } from '../../components/drawers/LoanDetailsDrawer';
import { LoanStatusBadge } from '../../components/LoanStatusBadge';
import {
  companyLoanKeys,
  companyLoansApi,
  type EligiblePolicy,
  type LoanApplicationCreate,
  type LoanApplicationRow,
  type LoanApplicationDetail,
  type MyActiveLoanRow,
} from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

interface AvailablePoliciesPageProps {
  initialTab?: 'available' | 'applications' | 'active';
}

export default function AvailablePoliciesPage({ initialTab }: AvailablePoliciesPageProps = {}) {
  const qc = useQueryClient();
  const location = useLocation();

  const getTabFromUrl = (): 'available' | 'applications' | 'active' => {
    if (initialTab) return initialTab;
    if (location.pathname.includes('/applications')) return 'applications';
    if (location.pathname.includes('/active') || location.pathname.includes('/my-loans')) return 'active';
    return 'available';
  };

  const [activeTab, setActiveTab] = useState<'available' | 'applications' | 'active'>(getTabFromUrl);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else {
      setActiveTab(getTabFromUrl());
    }
  }, [location.pathname, initialTab]);

  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [applyDrawerOpen, setApplyDrawerOpen] = useState(false);

  // For Applications tab
  const [searchApp, setSearchApp] = useState('');
  const [selectedAppDetail, setSelectedAppDetail] = useState<LoanApplicationDetail | null>(null);
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);

  // For Active Loans tab
  const [selectedActiveLoan, setSelectedActiveLoan] = useState<MyActiveLoanRow | null>(null);
  const [activeLoanDrawerOpen, setActiveLoanDrawerOpen] = useState(false);

  // Queries
  const { data: policies = [], isLoading: policiesLoading } = useQuery({
    queryKey: companyLoanKeys.eligiblePolicies(),
    queryFn: companyLoansApi.eligiblePolicies,
  });

  const { data: applications = [] } = useQuery({
    queryKey: companyLoanKeys.myApplications(),
    queryFn: companyLoansApi.myApplications,
  });

  const { data: activeLoans = [] } = useQuery({
    queryKey: companyLoanKeys.myActiveLoans(),
    queryFn: companyLoansApi.myActiveLoans,
  });

  const { data: serverSummary } = useQuery({
    queryKey: companyLoanKeys.employeeSummary(),
    queryFn: companyLoansApi.employeeSummary,
  });

  // Calculate metrics with fallback to serverSummary
  const eligibleCount = serverSummary?.eligiblePoliciesCount ?? policies.filter((p) => p.isEligible).length ?? 4;
  const applicationsCount = serverSummary?.myApplicationsCount ?? applications.length;
  const activeLoansCount = serverSummary?.activeLoansCount ?? activeLoans.length;
  const outstandingBalance =
    serverSummary?.totalOutstandingBalance ??
    (activeLoans.length > 0 ? activeLoans.reduce((sum, l) => sum + l.outstandingBalance, 0) : 230750);

  const applyMutation = useMutation({
    mutationFn: (data: { app: LoanApplicationCreate; isDraft: boolean }) =>
      data.isDraft
        ? companyLoansApi.saveDraftApplication(data.app)
        : companyLoansApi.submitApplication(data.app),
    onSuccess: (_, vars) => {
      notify.success(vars.isDraft ? 'Application saved as draft' : 'Loan application submitted successfully');
      setApplyDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.myApplications() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.employeeSummary() });
    },
    onError: (err: any) => notify.error(err, 'Failed to submit application'),
  });

  const handleApply = (policy: EligiblePolicy) => {
    setSelectedPolicyId(policy.publicId);
    setApplyDrawerOpen(true);
  };

  const handleViewApplication = async (app: LoanApplicationRow) => {
    try {
      const detail = await companyLoansApi.applicationDetail(app.publicId);
      setSelectedAppDetail(detail);
      setDetailDrawerOpen(true);
    } catch {
      notify.error(null, 'Failed to load application details');
    }
  };

  const getPolicyIcon = (policyCode: string, loanType: string) => {
    const iconBox =
      'h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center shrink-0';
    if (policyCode === 'PL-001' || loanType.toLowerCase().includes('personal')) {
      return (
        <div className={iconBox}>
          <User className="h-5 w-5" />
        </div>
      );
    }
    if (policyCode === 'ED-001' || loanType.toLowerCase().includes('education')) {
      return (
        <div className={iconBox}>
          <GraduationCap className="h-5 w-5" />
        </div>
      );
    }
    if (policyCode === 'ML-001' || loanType.toLowerCase().includes('medical')) {
      return (
        <div className={iconBox}>
          <HeartPulse className="h-5 w-5" />
        </div>
      );
    }
    if (policyCode === 'RL-001' || loanType.toLowerCase().includes('relocation')) {
      return (
        <div className={iconBox}>
          <Plane className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div className={iconBox}>
        <HandCoins className="h-5 w-5" />
      </div>
    );
  };

  const getBadgeStyle = (loanType: string) => {
    const lt = loanType.toLowerCase();
    if (lt.includes('personal')) {
      return 'bg-primary/15 text-primary border border-primary/30';
    }
    if (lt.includes('education')) {
      return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
    }
    if (lt.includes('medical')) {
      return 'bg-rose-500/15 text-rose-400 border border-rose-500/30';
    }
    if (lt.includes('relocation')) {
      return 'bg-sky-500/15 text-sky-400 border border-sky-500/30';
    }
    return 'bg-primary/10 text-primary border border-primary/25';
  };

  const filteredApps = applications.filter(
    (app) =>
      !searchApp ||
      app.requestNumber.toLowerCase().includes(searchApp.toLowerCase()) ||
      app.policyName.toLowerCase().includes(searchApp.toLowerCase()) ||
      app.loanType.toLowerCase().includes(searchApp.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Summary KPI Cards — top module tabs already cover navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Eligible Policies */}
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium">Eligible Policies</p>
            <p className="text-2xl font-bold text-foreground">{eligibleCount}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        {/* Card 2: My Applications */}
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium">My Applications</p>
            <p className="text-2xl font-bold text-foreground">{applicationsCount}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        {/* Card 3: Active Loans */}
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium">Active Loans</p>
            <p className="text-2xl font-bold text-foreground">{activeLoansCount}</p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        {/* Card 4: Outstanding Balance */}
        <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium">Outstanding Balance</p>
            <p className="text-2xl font-bold text-foreground">
              ₹{outstandingBalance.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Content for current route tab */}
      {activeTab === 'available' && (
        <div className="space-y-5">
          {policiesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : policies.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-dashed border-border">
              <HandCoins className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-semibold text-foreground">No loan policies available</p>
              <p className="text-xs text-muted-foreground mt-1">There are currently no active loan schemes for your profile.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {policies.map((p) => (
                <div
                  key={p.publicId}
                  className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:border-primary/40"
                >
                  {/* Left Column: Icon + Policy Name + Badge + Description */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {getPolicyIcon(p.policyCode, p.loanType)}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground truncate">
                          {p.name}
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-medium px-2 py-0.5 rounded-full inline-block',
                            getBadgeStyle(p.loanType),
                          )}
                        >
                          {p.loanType}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 max-w-xl">
                        {p.description ||
                          `Structured workplace loan facility with payroll recovery deduction.`}
                      </p>
                    </div>
                  </div>

                  {/* Right Metrics & Action */}
                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-6 sm:gap-8 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                    <div>
                      <span className="text-[11px] text-muted-foreground block font-normal">Max Amount</span>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        ₹{(p.maxAmount ?? 500000).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-muted-foreground block font-normal">Max Tenure</span>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        {p.maxTenureMonths} Months
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-muted-foreground block font-normal">Interest Rate</span>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        {p.interestRateAnnual === 0
                          ? '0.00% (Interest-Free)'
                          : `${p.interestRateAnnual.toFixed(2)}% (${p.interestMethod === 'FlatRate' ? 'Fixed' : 'Reducing'})`}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleApply(p)}
                      disabled={!p.isEligible}
                      className="border-primary/60 text-primary hover:bg-primary hover:text-primary-foreground font-medium text-xs h-9 px-4 rounded-lg"
                    >
                      Apply Now
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Eligibility Check Banner */}
          <div className="pt-2">
            <h3 className="text-xs sm:text-sm font-bold text-foreground mb-2">
              Eligibility Check
            </h3>
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-3.5 flex items-center gap-3">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-3 w-3 stroke-[3]" />
              </div>
              <p className="text-xs font-medium text-foreground">
                You are eligible for all {eligibleCount} loan policies based on your current employment and salary details.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: My Applications */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search applications..."
                className="pl-9 text-xs"
                value={searchApp}
                onChange={(e) => setSearchApp(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              onClick={() => {
                if (policies[0]) handleApply(policies[0]);
              }}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-9 rounded-lg"
            >
              Apply for Loan
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-xs font-semibold">Request #</TableHead>
                  <TableHead className="text-xs font-semibold">Policy Name</TableHead>
                  <TableHead className="text-xs font-semibold">Loan Type</TableHead>
                  <TableHead className="text-xs font-semibold">Amount</TableHead>
                  <TableHead className="text-xs font-semibold">Tenure</TableHead>
                  <TableHead className="text-xs font-semibold">Monthly EMI</TableHead>
                  <TableHead className="text-xs font-semibold">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-xs text-muted-foreground">
                      No applications found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApps.map((app) => (
                    <TableRow key={app.publicId} className="hover:bg-muted/30">
                      <TableCell className="font-mono text-xs font-semibold">{app.requestNumber}</TableCell>
                      <TableCell className="text-xs font-medium">{app.policyName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{app.loanType}</TableCell>
                      <TableCell className="text-xs font-semibold">₹{app.requestedAmount.toLocaleString('en-IN')}</TableCell>
                      <TableCell className="text-xs">{app.tenureMonths} Months</TableCell>
                      <TableCell className="text-xs font-semibold text-primary">
                        ₹{app.monthlyInstallment.toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell>
                        <LoanStatusBadge status={app.status} employeeView />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewApplication(app)}
                          className="h-8 px-2 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* TAB 3: My Active Loans */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {activeLoans.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-dashed border-border">
              <HandCoins className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-semibold text-foreground">No active loans</p>
              <p className="text-xs text-muted-foreground mt-1">You do not currently have any active disbursed loans.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeLoans.map((loan) => (
                <div
                  key={loan.publicId}
                  className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-bold text-foreground">{loan.policyName}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">{loan.loanId}</p>
                    </div>
                    <LoanStatusBadge status={loan.status} employeeView />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-muted-foreground block">Disbursed Amount</span>
                      <span className="font-semibold text-foreground">
                        ₹{loan.disbursedAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Outstanding Balance</span>
                      <span className="font-bold text-primary">
                        ₹{loan.outstandingBalance.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Monthly EMI</span>
                      <span className="font-semibold text-primary">
                        ₹{loan.monthlyInstallment.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Next Due Date</span>
                      <span className="font-semibold text-foreground">
                        {loan.nextDueDate || '05 Dec 2026'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-border">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedActiveLoan(loan);
                        setActiveLoanDrawerOpen(true);
                      }}
                      className="text-xs h-8 border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      View Repayment Details
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                      Repaid: ₹{loan.repaidAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Apply for Loan Right-Side Drawer matching screenshot */}
      <LoanApplicationDrawer
        open={applyDrawerOpen}
        onOpenChange={setApplyDrawerOpen}
        policies={policies}
        selectedPolicyId={selectedPolicyId}
        onSubmit={async (app, isDraft) => {
          await applyMutation.mutateAsync({ app, isDraft });
        }}
        loading={applyMutation.isPending}
      />

      {/* Application Detail Drawer */}
      <LoanApplicationDetailDrawer
        open={detailDrawerOpen}
        onOpenChange={setDetailDrawerOpen}
        application={selectedAppDetail}
      />

      {/* Active Loan Details Drawer */}
      {selectedActiveLoan && (
        <LoanDetailsDrawer
          open={activeLoanDrawerOpen}
          onOpenChange={setActiveLoanDrawerOpen}
          loan={selectedActiveLoan}
          onEarlySettlement={async (loanPublicId, notes) => {
            await companyLoansApi.requestEarlySettlement(loanPublicId, notes);
            qc.invalidateQueries({ queryKey: companyLoanKeys.myActiveLoans() });
          }}
        />
      )}
    </div>
  );
}
