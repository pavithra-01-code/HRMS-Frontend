import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Download,
  FileBarChart2,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageTransition } from '@/components/motion/PageTransition';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  splApi,
  splKeys,
  type SplEmployeeLookupDto,
  type SplLeaderEligibilityDto,
  type SplPolicyDto,
  type SplSeedInitialLeadersResultDto,
} from '@/services/hrms/spl';
import { notify } from '@/services/notification/toast.service';

interface SplConfigurationPageProps {
  panel?: boolean;
  toolbarSearch?: ReactNode;
}

function toggleListValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

export function SplConfigurationPage({ panel = false, toolbarSearch }: SplConfigurationPageProps) {
  if (!panel) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    usePageTitle('Special Permission Leave Configuration');
  }
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const [activeTab, setActiveTab] = useState('policy');
  const [year, setYear] = useState(currentYear);

  const policyQuery = useQuery({
    queryKey: splKeys.policy(year),
    queryFn: () => splApi.getPolicy(year),
  });
  const lookupsQuery = useQuery({
    queryKey: splKeys.lookups(year),
    queryFn: () => splApi.getLookups(year),
  });
  const leadersQuery = useQuery({
    queryKey: splKeys.leaders(year),
    queryFn: () => splApi.getEligibleLeaders(year),
  });
  const grantsQuery = useQuery({
    queryKey: splKeys.entitlements(year),
    queryFn: () => splApi.getEntitlementGrants(year),
    enabled: activeTab === 'entitlements',
  });

  // Policy draft
  const [draft, setDraft] = useState<SplPolicyDto | null>(null);
  useEffect(() => {
    if (policyQuery.data) {
      setDraft({
        ...policyQuery.data,
        eligibleSalaryStructureIds: policyQuery.data.eligibleSalaryStructureIds ?? [],
        allowedRecipientDepartmentIds: policyQuery.data.allowedRecipientDepartmentIds ?? [],
        allowedRecipientCategories: policyQuery.data.allowedRecipientCategories ?? [],
        applicableCategories: policyQuery.data.applicableCategories ?? [],
      });
    }
  }, [policyQuery.data]);

  // Add eligible leader drawer state
  const [addLeaderOpen, setAddLeaderOpen] = useState(false);
  const [leaderSearch, setLeaderSearch] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<SplEmployeeLookupDto | null>(null);
  const [leaderOverride, setLeaderOverride] = useState(false);
  const [leaderOverrideReason, setLeaderOverrideReason] = useState('');
  const [leaderIndividualDays, setLeaderIndividualDays] = useState('');

  // Remove leader confirmation
  const [removeTarget, setRemoveTarget] = useState<SplLeaderEligibilityDto | null>(null);
  const [removeReason, setRemoveReason] = useState('');

  // Seed initial 6 leaders report
  const [seedResult, setSeedResult] = useState<SplSeedInitialLeadersResultDto | null>(null);

  // Entitlement grant drawer state
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantScope, setGrantScope] = useState<'all' | 'single'>('single');
  const [grantEmployeeId, setGrantEmployeeId] = useState('');
  const [grantDays, setGrantDays] = useState('');
  const [grantType, setGrantType] = useState('Initial');
  const [grantEffective, setGrantEffective] = useState(`${currentYear}-01-01`);
  const [grantExpiry, setGrantExpiry] = useState(`${currentYear}-12-31`);
  const [grantRemarks, setGrantRemarks] = useState('');

  // Report filters
  const [repDepartmentId, setRepDepartmentId] = useState('ALL');
  const [repSalaryStructureId, setRepSalaryStructureId] = useState('ALL');
  const [repLeaderId, setRepLeaderId] = useState('ALL');
  const [repStatus, setRepStatus] = useState('ALL');
  const [repFromDate, setRepFromDate] = useState('');
  const [repToDate, setRepToDate] = useState('');

  const reportParams = {
    leaveYear: year,
    departmentId: repDepartmentId !== 'ALL' ? repDepartmentId : undefined,
    salaryStructureId: repSalaryStructureId !== 'ALL' ? repSalaryStructureId : undefined,
    leaderId: repLeaderId !== 'ALL' ? repLeaderId : undefined,
    transferStatus: repStatus !== 'ALL' ? repStatus : undefined,
    fromDate: repFromDate || undefined,
    toDate: repToDate || undefined,
  };

  const reportQuery = useQuery({
    queryKey: splKeys.report(reportParams),
    queryFn: () => splApi.getReport(reportParams),
    enabled: activeTab === 'reports' || activeTab === 'audit',
  });

  const candidateSearchQuery = useQuery({
    queryKey: splKeys.recipients(`add-leader:${leaderSearch}`, year),
    queryFn: () => splApi.searchRecipients(leaderSearch, year),
    enabled: addLeaderOpen,
  });

  const savePolicyMutation = useMutation({
    mutationFn: () => {
      if (!draft) throw new Error('Policy not loaded.');
      return splApi.savePolicy(draft);
    },
    onSuccess: (updated) => {
      setDraft(updated);
      notify.success('Special Permission Leave policy saved successfully.');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const seedLeadersMutation = useMutation({
    mutationFn: splApi.seedInitialLeaders,
    onSuccess: (res) => {
      setSeedResult(res);
      notify.success(
        `Initial leadership sync completed: ${res.addedCount} added, ${res.alreadyPresentCount} already configured.`,
      );
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const addLeaderMutation = useMutation({
    mutationFn: () => {
      if (!selectedCandidate) throw new Error('Select an employee to add.');
      return splApi.addEligibleLeader({
        employeeId: selectedCandidate.id,
        isHrOverride: leaderOverride,
        overrideReason: leaderOverrideReason.trim() || null,
        individualEntitlementDays: leaderIndividualDays.trim()
          ? Number.parseFloat(leaderIndividualDays)
          : null,
        effectiveFrom: `${year}-01-01`,
        effectiveTo: `${year}-12-31`,
      });
    },
    onSuccess: (added) => {
      notify.success(`${added.employeeName} added to SPL leadership eligibility.`);
      setAddLeaderOpen(false);
      setSelectedCandidate(null);
      setLeaderSearch('');
      setLeaderOverride(false);
      setLeaderOverrideReason('');
      setLeaderIndividualDays('');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const removeLeaderMutation = useMutation({
    mutationFn: () => {
      if (!removeTarget) throw new Error('No leader selected.');
      return splApi.removeEligibleLeader(removeTarget.id, removeReason.trim() || undefined);
    },
    onSuccess: () => {
      notify.success('Leadership eligibility removed. Historical transactions remain preserved.');
      setRemoveTarget(null);
      setRemoveReason('');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const grantMutation = useMutation({
    mutationFn: async () => {
      const parsedDays = Number.parseFloat(grantDays);
      if (!Number.isFinite(parsedDays) || parsedDays <= 0) {
        throw new Error('Enter a valid positive number of SPL days to grant.');
      }
      const eligible = (leadersQuery.data ?? []).filter((l) => l.currentlyEligible);
      const targets =
        grantScope === 'all'
          ? eligible.map((l) => l.employeeId)
          : grantEmployeeId
            ? [grantEmployeeId]
            : [];
      if (targets.length === 0) throw new Error('Select an eligible leader.');

      for (const empId of targets) {
        await splApi.grantEntitlement({
          employeeId: empId,
          leaveYear: year,
          grantType,
          grantedDays: parsedDays,
          carriedForwardDays: 0,
          effectiveDate: grantEffective || null,
          expiryDate: grantExpiry || null,
          remarks: grantRemarks.trim() || null,
        });
      }
      return targets.length;
    },
    onSuccess: (count) => {
      notify.success(`Granted SPL entitlement to ${count} eligible leader(s).`);
      setGrantOpen(false);
      setGrantDays('');
      setGrantRemarks('');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  if (policyQuery.isLoading || lookupsQuery.isLoading || !draft) {
    return <LoadingState label="Loading Special Permission Leave configuration…" />;
  }

  const lookups = lookupsQuery.data!;
  const leaders = leadersQuery.data ?? [];
  const grants = grantsQuery.data ?? [];
  const reportRows = reportQuery.data?.rows ?? [];
  const auditLogs = reportQuery.data?.recentAuditLogs ?? [];

  return (
    <PageTransition>
      <div className="space-y-5">
        {!panel && (
          <PageHeader
            title="Special Permission Leave Configuration"
            description="Configure SPL policy rules, leadership eligibility, entitlements, transfer controls, approvals, and organization-wide reports."
          />
        )}

        {toolbarSearch && (
          <div className="flex flex-wrap items-center justify-between gap-3">{toolbarSearch}</div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="policy">Policy & Transfer Rules</TabsTrigger>
            <TabsTrigger value="eligibility">
              Leadership Eligibility ({leaders.filter((l) => l.currentlyEligible).length})
            </TabsTrigger>
            <TabsTrigger value="entitlements">Entitlement Grants</TabsTrigger>
            <TabsTrigger value="reports">Organization Reports</TabsTrigger>
            <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          </TabsList>

          {/* TAB 1: POLICY, ENTITLEMENT RULES, TRANSFER RULES & APPROVAL RULES */}
          <TabsContent value="policy" className="space-y-5">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">General Policy Configuration</CardTitle>
                  <CardDescription>
                    Controls the linked leave type ({draft.leaveCode}) and validity window.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="spl-enabled" className="text-xs text-muted-foreground">
                    SPL Enabled
                  </Label>
                  <Switch
                    id="spl-enabled"
                    checked={draft.isEnabled}
                    onCheckedChange={(checked) => setDraft({ ...draft, isEnabled: checked })}
                  />
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Leave Name</Label>
                  <Input
                    value={draft.leaveName}
                    onChange={(e) => setDraft({ ...draft, leaveName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Leave Code</Label>
                  <Input
                    value={draft.leaveCode}
                    onChange={(e) =>
                      setDraft({ ...draft, leaveCode: e.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Policy Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(status) => setDraft({ ...draft, status })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Draft">Draft</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Leave Year / Financial Year</Label>
                  <Input
                    type="number"
                    value={draft.leaveYear}
                    onChange={(e) =>
                      setDraft({ ...draft, leaveYear: Number(e.target.value) || currentYear })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Effective From</Label>
                  <Input
                    type="date"
                    value={draft.effectiveFrom}
                    onChange={(e) => setDraft({ ...draft, effectiveFrom: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Effective To (Optional)</Label>
                  <Input
                    type="date"
                    value={draft.effectiveTo ?? ''}
                    onChange={(e) => setDraft({ ...draft, effectiveTo: e.target.value || null })}
                  />
                </div>
                <div className="space-y-1.5 md:col-span-3">
                  <Label>Policy Description</Label>
                  <Textarea
                    rows={2}
                    value={draft.description ?? ''}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Describe eligibility, usage, and transfer governance for SPL."
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Entitlement Configuration</CardTitle>
                <CardDescription>
                  Choose how HR allocates SPL days to eligible leaders. Quantities are never
                  hardcoded.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Allocation Method</Label>
                  <Select
                    value={draft.entitlementMethod}
                    onValueChange={(v) => setDraft({ ...draft, entitlementMethod: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Fixed">Fixed (Same days for all leaders)</SelectItem>
                      <SelectItem value="Individual">Individual (Per-leader days)</SelectItem>
                      <SelectItem value="Manual">Manual (Super Admin grants manually)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Default Fixed Entitlement Days</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="Set by HR"
                    value={draft.fixedEntitlementDays ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        fixedEntitlementDays: e.target.value
                          ? Number.parseFloat(e.target.value)
                          : null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Maximum Entitlement Cap (Days)</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="No cap"
                    value={draft.maxEntitlementDays ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        maxEntitlementDays: e.target.value
                          ? Number.parseFloat(e.target.value)
                          : null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Renewal Frequency</Label>
                  <Select
                    value={draft.renewalFrequency}
                    onValueChange={(v) => setDraft({ ...draft, renewalFrequency: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Annual">Annual</SelectItem>
                      <SelectItem value="None">One-time / None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Expiry Handling</Label>
                  <Select
                    value={draft.expiryHandling}
                    onValueChange={(v) => setDraft({ ...draft, expiryHandling: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lapse">Lapse on Expiry</SelectItem>
                      <SelectItem value="CarryForward">Carry Forward (Up to Cap)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Max Carry-Forward Days</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    disabled={!draft.carryForwardEnabled}
                    value={draft.maxCarryForwardDays ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        maxCarryForwardDays: e.target.value
                          ? Number.parseFloat(e.target.value)
                          : null,
                      })
                    }
                  />
                </div>

                <div className="md:col-span-3 flex flex-wrap gap-6 pt-1">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={draft.annualRenewalEnabled}
                      onCheckedChange={(v) => setDraft({ ...draft, annualRenewalEnabled: v })}
                    />
                    Annual Renewal
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={draft.carryForwardEnabled}
                      onCheckedChange={(v) => setDraft({ ...draft, carryForwardEnabled: v })}
                    />
                    Enable Carry-Forward
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={draft.allowAdditionalGrants}
                      onCheckedChange={(v) => setDraft({ ...draft, allowAdditionalGrants: v })}
                    />
                    Allow Additional Entitlement Grants
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={draft.allowNegativeBalance}
                      onCheckedChange={(v) => setDraft({ ...draft, allowNegativeBalance: v })}
                    />
                    Allow Negative Balance (Default: No)
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Transfer & Recipient Governance</CardTitle>
                <CardDescription>
                  By default, authorized leaders can transfer SPL to any active employee across any
                  department, and recipients cannot redistribute received SPL.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(
                    [
                      ['transfersEnabled', 'Enable SPL Transfers'],
                      ['allowTransferToAnyActiveEmployee', 'Allow Transfer to Any Active Employee'],
                      ['allowMultipleTransfers', 'Allow Multiple Transfers to Same Recipient'],
                      ['allowPartialDayTransfer', 'Allow Partial-Day Transfers'],
                      ['requireTransferReason', 'Require Transfer Reason'],
                      ['requireTransferRemarks', 'Require Additional Remarks'],
                      ['requireTransferApproval', 'Require Approval Before Transfer'],
                      ['allowTransferCancellation', 'Allow Transfer Cancellation'],
                      ['allowTransferReversal', 'Allow Unused Transfer Reversal'],
                      ['allowRecipientRedistribution', 'Allow Recipients to Redistribute SPL'],
                      ['allowSelfTransfer', 'Allow Self-Transfer'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium"
                    >
                      <span>{label}</span>
                      <Switch
                        checked={Boolean(draft[key])}
                        onCheckedChange={(checked) => setDraft({ ...draft, [key]: checked })}
                      />
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Minimum Transferable Unit (Days)</Label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0.25"
                      value={draft.minTransferableUnit}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          minTransferableUnit: Number.parseFloat(e.target.value) || 0.5,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Days Per Transfer</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="No per-transfer limit"
                      value={draft.maxDaysPerTransfer ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          maxDaysPerTransfer: e.target.value
                            ? Number.parseFloat(e.target.value)
                            : null,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Cumulative Days Per Recipient</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="No cumulative limit"
                      value={draft.maxCumulativeDaysPerRecipient ?? ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          maxCumulativeDaysPerRecipient: e.target.value
                            ? Number.parseFloat(e.target.value)
                            : null,
                        })
                      }
                    />
                  </div>
                </div>

                {!draft.allowTransferToAnyActiveEmployee && (
                  <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-muted/20 p-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Allowed Recipient Departments</Label>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto pr-2">
                        {(lookups.departments ?? []).map((dept) => (
                          <label key={dept.id} className="flex items-center gap-2 text-xs">
                            <Checkbox
                              checked={draft.allowedRecipientDepartmentIds.includes(dept.id)}
                              onCheckedChange={() =>
                                setDraft({
                                  ...draft,
                                  allowedRecipientDepartmentIds: toggleListValue(
                                    draft.allowedRecipientDepartmentIds,
                                    dept.id,
                                  ),
                                })
                              }
                            />
                            {dept.name}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Allowed Employee Categories</Label>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto pr-2">
                        {(lookups.employmentTypes ?? []).map((cat) => (
                          <label key={cat} className="flex items-center gap-2 text-xs">
                            <Checkbox
                              checked={draft.allowedRecipientCategories.includes(cat)}
                              onCheckedChange={() =>
                                setDraft({
                                  ...draft,
                                  allowedRecipientCategories: toggleListValue(
                                    draft.allowedRecipientCategories,
                                    cat,
                                  ),
                                })
                              }
                            />
                            {cat}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Approval Workflow Configuration</CardTitle>
                <CardDescription>
                  Transfer approval and employee leave application approval are governed separately.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>1. SPL Balance Transfer Approval Mode</Label>
                  <Select
                    value={draft.transferApprovalMode}
                    onValueChange={(v) => setDraft({ ...draft, transferApprovalMode: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NoApproval">
                        No Additional Transfer Approval (Immediate)
                      </SelectItem>
                      <SelectItem value="HrOrSuperAdmin">HR / Super Admin Approval</SelectItem>
                      <SelectItem value="ConfiguredHierarchy">
                        Configured Approval Hierarchy
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>2. Employee SPL Leave Application Approval Mode</Label>
                  <Select
                    value={draft.leaveApplicationApprovalMode}
                    onValueChange={(v) => setDraft({ ...draft, leaveApplicationApprovalMode: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ExistingWorkflow">
                        Existing Employee Leave Approval Workflow (Default)
                      </SelectItem>
                      <SelectItem value="GrantingLeader">Leader Who Granted SPL</SelectItem>
                      <SelectItem value="HrOrSuperAdmin">HR / Super Admin</SelectItem>
                      <SelectItem value="ConfiguredHierarchy">
                        Configured Approval Hierarchy
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                type="button"
                disabled={savePolicyMutation.isPending}
                onClick={() => savePolicyMutation.mutate()}
              >
                <Save className="mr-1.5 h-4 w-4" />
                {savePolicyMutation.isPending ? 'Saving Policy…' : 'Save SPL Policy Configuration'}
              </Button>
            </div>
          </TabsContent>

          {/* TAB 2: LEADERSHIP ELIGIBILITY CONFIGURATION */}
          <TabsContent value="eligibility" className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Eligibility Rules & Salary Structures</CardTitle>
                <CardDescription>
                  Configure salary structure eligibility, manual leadership list, and HR overrides
                  independently.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ['enableSalaryStructureEligibility', 'Salary Structure Eligibility'],
                      ['enableManualLeaderEligibility', 'Manual Leadership List'],
                      ['enableAutoEligibilityValidation', 'Automatic Eligibility Validation'],
                      ['allowHrEligibilityOverride', 'Allow HR Override (Audited)'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium"
                    >
                      <span>{label}</span>
                      <Switch
                        checked={Boolean(draft[key])}
                        onCheckedChange={(checked) => setDraft({ ...draft, [key]: checked })}
                      />
                    </label>
                  ))}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold">
                    Eligible Salary Structures (e.g., Leadership Salary Structure)
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {(lookups.salaryStructures ?? []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No salary structures found in Payroll configuration.
                      </p>
                    ) : (
                      (lookups.salaryStructures ?? []).map((ss) => {
                        const checked = draft.eligibleSalaryStructureIds.includes(ss.id);
                        return (
                          <button
                            key={ss.id}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                eligibleSalaryStructureIds: toggleListValue(
                                  draft.eligibleSalaryStructureIds,
                                  ss.id,
                                ),
                              })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                              checked
                                ? 'border-primary bg-primary/15 text-primary'
                                : 'border-border bg-card text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            {ss.name}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-border">
                  <Button
                    variant="outline"
                    type="button"
                    disabled={seedLeadersMutation.isPending}
                    onClick={() => seedLeadersMutation.mutate()}
                  >
                    <Sparkles className="mr-1.5 h-4 w-4 text-amber-500" />
                    {seedLeadersMutation.isPending
                      ? 'Resolving Initial 6 Leaders…'
                      : 'Resolve & Configure Initial 6 Leaders'}
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setAddLeaderOpen(true)}
                    >
                      <UserPlus className="mr-1.5 h-4 w-4" />
                      Add Eligible Leader
                    </Button>
                    <Button
                      type="button"
                      disabled={savePolicyMutation.isPending}
                      onClick={() => savePolicyMutation.mutate()}
                    >
                      <Save className="mr-1.5 h-4 w-4" />
                      Save Eligibility Rules
                    </Button>
                  </div>
                </div>

                {seedResult && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-foreground">
                      Initial Leadership Resolution Report
                    </p>
                    <p className="text-muted-foreground">
                      Salary Structures Linked: {seedResult.salaryStructuresLinkedCount} · Added:{' '}
                      {seedResult.addedCount} · Already Configured: {seedResult.alreadyPresentCount}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(seedResult.candidates ?? []).map((c) => (
                        <Badge
                          key={c.searchName}
                          variant="outline"
                          className={
                            c.matchStatus === 'Matched' || c.matchStatus === 'AlreadyConfigured'
                              ? 'border-emerald-500/40 text-emerald-600'
                              : c.matchStatus === 'Ambiguous'
                                ? 'border-amber-500/40 text-amber-600'
                                : 'border-destructive/40 text-destructive'
                          }
                        >
                          {c.searchName}: {c.matchStatus}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Configured Leadership Roster (FY {year})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {leaders.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={Users}
                      title="No eligible leaders configured yet"
                      description="Use 'Resolve & Configure Initial 6 Leaders' or 'Add Eligible Leader' to populate the leadership list."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee ID</TableHead>
                          <TableHead>Employee</TableHead>
                          <TableHead>Salary Structure</TableHead>
                          <TableHead>Eligibility Basis</TableHead>
                          <TableHead className="text-right">Individual Days</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leaders.map((leader) => (
                          <TableRow key={leader.id}>
                            <TableCell className="font-mono text-xs">
                              {leader.employeeCode}
                            </TableCell>
                            <TableCell className="text-xs">
                              <div className="font-medium">{leader.employeeName}</div>
                              <div className="text-muted-foreground">
                                {[leader.departmentName, leader.designationName]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs">
                              {leader.salaryStructureName ?? '—'}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {leader.meetsSalaryStructureRule && (
                                  <Badge variant="outline" className="text-[10px]">
                                    Salary Structure
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-[10px]">
                                  {leader.sourceType}
                                </Badge>
                                {leader.isHrOverride && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    HR Override
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium">
                              {leader.individualEntitlementDays != null
                                ? `${leader.individualEntitlementDays} d`
                                : 'Policy Default'}
                            </TableCell>
                            <TableCell>
                              <StatusBadge
                                tone={leader.currentlyEligible ? 'success' : 'warning'}
                                label={leader.currentlyEligible ? 'Eligible' : 'Not Eligible'}
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setRemoveTarget(leader);
                                  setRemoveReason('');
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: ENTITLEMENT GRANTS */}
          <TabsContent value="entitlements" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">Leadership SPL Entitlement Grants</CardTitle>
                  <CardDescription>
                    Every grant records an immutable ENTITLEMENT_GRANT ledger transaction and audit
                    entry.
                  </CardDescription>
                </div>
                <Button type="button" onClick={() => setGrantOpen(true)}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Grant SPL Entitlement
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {grantsQuery.isLoading ? (
                  <div className="p-6">
                    <LoadingState label="Loading entitlement grants…" />
                  </div>
                ) : grants.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={Award}
                      title="No SPL entitlements granted yet"
                      description="Click 'Grant SPL Entitlement' to allocate SPL days to eligible leaders."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee ID</TableHead>
                          <TableHead>Leader Name</TableHead>
                          <TableHead>Grant Type</TableHead>
                          <TableHead className="text-right">Granted Days</TableHead>
                          <TableHead>Effective / Expiry</TableHead>
                          <TableHead>Remarks</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {grants.map((g) => (
                          <TableRow key={g.id}>
                            <TableCell className="font-mono text-xs">{g.employeeCode}</TableCell>
                            <TableCell className="text-xs font-medium">{g.employeeName}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[11px]">
                                {g.grantType}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs font-semibold text-emerald-600">
                              +{g.grantedDays} d
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {g.effectiveDate}
                              {g.expiryDate ? ` → ${g.expiryDate}` : ''}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {g.remarks ?? '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: ORGANIZATION-WIDE SPL REPORTS */}
          <TabsContent value="reports" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">
                    Organization-wide SPL Traceability Report
                  </CardTitle>
                  <CardDescription>
                    Trace every SPL day from its original entitlement owner to the recipient and
                    eventual consumption or reversal.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() =>
                    splApi
                      .exportReportCsv(reportParams)
                      .catch((err) => notify.error(getErrorMessage(err)))
                  }
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  Export CSV
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
                  <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent>
                      {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          FY {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={repLeaderId} onValueChange={setRepLeaderId}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Leaders" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Leaders</SelectItem>
                      {leaders.map((l) => (
                        <SelectItem key={l.employeeId} value={l.employeeId}>
                          {l.employeeName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={repDepartmentId} onValueChange={setRepDepartmentId}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Departments</SelectItem>
                      {(lookups.departments ?? []).map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={repSalaryStructureId} onValueChange={setRepSalaryStructureId}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Structures" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Salary Structures</SelectItem>
                      {(lookups.salaryStructures ?? []).map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={repStatus} onValueChange={setRepStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Transfer Statuses</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="PendingApproval">Pending Approval</SelectItem>
                      <SelectItem value="PartiallyReversed">Partially Reversed</SelectItem>
                      <SelectItem value="Reversed">Reversed</SelectItem>
                      <SelectItem value="Rejected">Rejected</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-1">
                    <Input
                      type="date"
                      value={repFromDate}
                      onChange={(e) => setRepFromDate(e.target.value)}
                      title="From Date"
                    />
                    <Input
                      type="date"
                      value={repToDate}
                      onChange={(e) => setRepToDate(e.target.value)}
                      title="To Date"
                    />
                  </div>
                </div>

                {reportQuery.isLoading ? (
                  <LoadingState label="Generating SPL report…" />
                ) : reportRows.length === 0 ? (
                  <EmptyState
                    icon={FileBarChart2}
                    title="No SPL transfer records match these filters"
                    description="Adjust the filters or record transfers to populate this report."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Original Owner</TableHead>
                          <TableHead>From Leader</TableHead>
                          <TableHead>To Employee</TableHead>
                          <TableHead>Department</TableHead>
                          <TableHead className="text-right">Transferred</TableHead>
                          <TableHead className="text-right">Consumed</TableHead>
                          <TableHead className="text-right">Reversed</TableHead>
                          <TableHead className="text-right">Remaining</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportRows.map((r) => (
                          <TableRow key={r.transferId}>
                            <TableCell className="text-xs whitespace-nowrap">
                              {new Date(r.transferDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-xs">{r.originalOwnerName}</TableCell>
                            <TableCell className="text-xs">
                              {r.fromLeaderName} ({r.fromLeaderCode})
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {r.toEmployeeName} ({r.toEmployeeCode})
                            </TableCell>
                            <TableCell className="text-xs">{r.toDepartment ?? '—'}</TableCell>
                            <TableCell className="text-right text-xs font-medium">
                              {r.transferredDays} d
                            </TableCell>
                            <TableCell className="text-right text-xs">{r.consumedDays} d</TableCell>
                            <TableCell className="text-right text-xs">{r.reversedDays} d</TableCell>
                            <TableCell className="text-right text-xs font-semibold text-emerald-600">
                              {r.remainingDays} d
                            </TableCell>
                            <TableCell>
                              <StatusBadge
                                tone={r.transferStatus === 'Completed' ? 'success' : 'warning'}
                                label={r.transferStatus}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5: AUDIT TRAIL */}
          <TabsContent value="audit">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  SPL Configuration & Entitlement Audit Trail
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {reportQuery.isLoading ? (
                  <LoadingState label="Loading SPL audit logs…" />
                ) : auditLogs.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={ShieldCheck}
                      title="No audit events yet"
                      description="All policy changes, leadership updates, grants, transfers, and reversals are logged automatically."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Timestamp</TableHead>
                          <TableHead>Action</TableHead>
                          <TableHead>Entity</TableHead>
                          <TableHead>Remarks</TableHead>
                          <TableHead>Actor</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-xs whitespace-nowrap">
                              {new Date(log.performedAt).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[11px]">
                                {log.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs">{log.entityType}</TableCell>
                            <TableCell className="text-xs">{log.remarks ?? '—'}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {log.performedByName ?? 'System'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Eligible Leader Right Drawer */}
        <CompactFormSheet
          open={addLeaderOpen}
          onOpenChange={setAddLeaderOpen}
          title="Add Eligible SPL Leader"
          description="Select an active employee to include in the SPL leadership eligibility list."
          footer={
            <>
              <Button variant="outline" onClick={() => setAddLeaderOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={addLeaderMutation.isPending || !selectedCandidate}
                onClick={() => addLeaderMutation.mutate()}
              >
                {addLeaderMutation.isPending ? 'Adding…' : 'Add Eligible Leader'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Search Active Employee</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={leaderSearch}
                  onChange={(e) => setLeaderSearch(e.target.value)}
                  placeholder="Search by employee ID or name…"
                />
              </div>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {(candidateSearchQuery.data ?? []).map((emp) => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedCandidate(emp)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted/60 ${
                      selectedCandidate?.id === emp.id ? 'bg-primary/10' : ''
                    }`}
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {emp.name} ({emp.employeeCode})
                      </p>
                      <p className="text-muted-foreground">
                        {[emp.departmentName, emp.designationName].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Individual Entitlement Days (Optional)</Label>
              <Input
                type="number"
                step="0.5"
                min="0"
                value={leaderIndividualDays}
                onChange={(e) => setLeaderIndividualDays(e.target.value)}
                placeholder="Used when Individual allocation method is configured"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium">
              <Switch checked={leaderOverride} onCheckedChange={setLeaderOverride} />
              HR Eligibility Override (Bypass Salary Structure Check)
            </label>

            {leaderOverride && (
              <div className="space-y-1.5">
                <Label>Override Reason (Audited)</Label>
                <Textarea
                  rows={2}
                  value={leaderOverrideReason}
                  onChange={(e) => setLeaderOverrideReason(e.target.value)}
                  placeholder="Document HR authorization reason"
                />
              </div>
            )}
          </div>
        </CompactFormSheet>

        {/* Grant Entitlement Right Drawer */}
        <CompactFormSheet
          open={grantOpen}
          onOpenChange={setGrantOpen}
          title="Grant Leadership SPL Entitlement"
          description="Credit SPL days to all eligible leaders (Fixed) or a specific leader (Individual/Manual)."
          footer={
            <>
              <Button variant="outline" onClick={() => setGrantOpen(false)}>
                Cancel
              </Button>
              <Button disabled={grantMutation.isPending} onClick={() => grantMutation.mutate()}>
                <Award className="mr-1.5 h-4 w-4" />
                {grantMutation.isPending ? 'Granting…' : 'Confirm Entitlement Grant'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Target Scope</Label>
              <Select
                value={grantScope}
                onValueChange={(v) => setGrantScope(v as 'all' | 'single')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Currently Eligible Leaders</SelectItem>
                  <SelectItem value="single">Single Specific Leader</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {grantScope === 'single' && (
              <div className="space-y-1.5">
                <Label>Select Leader</Label>
                <Select value={grantEmployeeId} onValueChange={setGrantEmployeeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose eligible leader" />
                  </SelectTrigger>
                  <SelectContent>
                    {leaders
                      .filter((l) => l.currentlyEligible)
                      .map((l) => (
                        <SelectItem key={l.employeeId} value={l.employeeId}>
                          {l.employeeName} ({l.employeeCode})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Days to Grant *</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={grantDays}
                  onChange={(e) => setGrantDays(e.target.value)}
                  placeholder="e.g., 10"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Grant Type</Label>
                <Select value={grantType} onValueChange={setGrantType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Initial">Initial Entitlement</SelectItem>
                    <SelectItem value="Additional">Additional Grant</SelectItem>
                    <SelectItem value="Adjustment">Adjustment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Effective Date</Label>
                <Input
                  type="date"
                  value={grantEffective}
                  onChange={(e) => setGrantEffective(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date</Label>
                <Input
                  type="date"
                  value={grantExpiry}
                  onChange={(e) => setGrantExpiry(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Textarea
                rows={2}
                value={grantRemarks}
                onChange={(e) => setGrantRemarks(e.target.value)}
                placeholder="Annual leadership SPL allocation"
              />
            </div>
          </div>
        </CompactFormSheet>

        {/* Remove Leader Confirmation AlertDialog */}
        <AlertDialog open={Boolean(removeTarget)} onOpenChange={(o) => !o && setRemoveTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Leadership SPL Eligibility?</AlertDialogTitle>
              <AlertDialogDescription>
                Removing {removeTarget?.employeeName} disables future SPL leadership eligibility
                while preserving all historical entitlement grants and transfer transactions.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1.5 py-2">
              <Label className="text-xs">Reason (Audited)</Label>
              <Input
                value={removeReason}
                onChange={(e) => setRemoveReason(e.target.value)}
                placeholder="Optional reason for audit log"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => removeLeaderMutation.mutate()}>
                Remove Eligibility
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageTransition>
  );
}
