import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Plus,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  offboardingApproverConfigApi,
  offboardingApproverConfigKeys,
  type ApproverRoleCard,
  type ApproverSettings,
  type ApproverValidationSummary,
  type DeptHeadMapping,
  type HrApproverMapping,
} from '@/services/hrms/offboardingApproverConfig';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { dayLabel, lifecycleTone } from '../utils/status';

const CONFIG_TABS = [
  { id: 'parallel', label: 'Parallel Approval' },
  { id: 'roles', label: 'Approval Roles' },
  { id: 'dept-heads', label: 'Department Head Mapping' },
  { id: 'hr-approvers', label: 'HR Approver Mapping' },
  { id: 'validation', label: 'Validation' },
  { id: 'notifications', label: 'Notifications' },
] as const;

type TabId = (typeof CONFIG_TABS)[number]['id'];

const DH_METHODS = [
  { value: 'DepartmentWise', label: 'Department-wise Assignment' },
  { value: 'ReportingManagersManager', label: "Reporting Manager's Manager" },
  { value: 'ManualPerRequest', label: 'Manual Assignment per Request' },
] as const;

const COVERAGE = [
  { value: 'AllDepartments', label: 'All Departments' },
  { value: 'SpecificDepartment', label: 'Specific Department' },
  { value: 'EmploymentEntity', label: 'Employment Entity' },
] as const;

type DhForm = {
  departmentId: string;
  primaryApproverId: string;
  backupApproverId: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  remarks: string;
};

type HrForm = {
  coverageType: string;
  departmentId: string;
  entityId: string;
  primaryApproverId: string;
  backupApproverId: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  remarks: string;
};

const emptyDh = (): DhForm => ({
  departmentId: '',
  primaryApproverId: '',
  backupApproverId: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
  status: 'Active',
  remarks: '',
});

const emptyHr = (): HrForm => ({
  coverageType: 'AllDepartments',
  departmentId: '',
  entityId: '',
  primaryApproverId: '',
  backupApproverId: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
  status: 'Active',
  remarks: '',
});

export type OffboardingApproverConfigDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function OffboardingApproverConfigDrawer({
  open,
  onOpenChange,
}: OffboardingApproverConfigDrawerProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>('parallel');
  const [dirty, setDirty] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<ApproverSettings | null>(null);
  const [selectedRole, setSelectedRole] = useState('ReportingManager');
  const [dhSearch, setDhSearch] = useState('');
  const [dhStatus, setDhStatus] = useState('All');
  const [hrSearch, setHrSearch] = useState('');
  const [hrStatus, setHrStatus] = useState('All');
  const [dhOpen, setDhOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const [editingDh, setEditingDh] = useState<DeptHeadMapping | null>(null);
  const [editingHr, setEditingHr] = useState<HrApproverMapping | null>(null);
  const [dhForm, setDhForm] = useState<DhForm>(emptyDh());
  const [hrForm, setHrForm] = useState<HrForm>(emptyHr());
  const [validation, setValidation] = useState<ApproverValidationSummary | null>(null);

  const settings = useQuery({
    queryKey: offboardingApproverConfigKeys.settings,
    queryFn: offboardingApproverConfigApi.settings,
    enabled: open,
  });
  const roles = useQuery({
    queryKey: offboardingApproverConfigKeys.roles,
    queryFn: offboardingApproverConfigApi.roles,
    enabled: open,
  });
  const lookups = useQuery({
    queryKey: offboardingApproverConfigKeys.lookups,
    queryFn: offboardingApproverConfigApi.lookups,
    enabled: open,
  });
  const dhFilters = {
    search: dhSearch || undefined,
    status: dhStatus === 'All' ? undefined : dhStatus,
  };
  const hrFilters = {
    search: hrSearch || undefined,
    status: hrStatus === 'All' ? undefined : hrStatus,
  };
  const deptHeads = useQuery({
    queryKey: offboardingApproverConfigKeys.departmentHeads(dhFilters),
    queryFn: () => offboardingApproverConfigApi.departmentHeads(dhFilters),
    enabled: open,
  });
  const hrApprovers = useQuery({
    queryKey: offboardingApproverConfigKeys.hrApprovers(hrFilters),
    queryFn: () => offboardingApproverConfigApi.hrApprovers(hrFilters),
    enabled: open,
  });

  useEffect(() => {
    if (open && settings.data) {
      setSettingsDraft(settings.data);
      setDirty(false);
      setActiveTab('parallel');
      setValidation(null);
    }
  }, [open, settings.data]);

  const draft = settingsDraft ?? settings.data ?? null;
  const tabIndex = CONFIG_TABS.findIndex((tab) => tab.id === activeTab);
  const isLastTab = activeTab === 'notifications';

  const patchSettings = (patch: Partial<ApproverSettings>) => {
    if (!draft) return;
    setSettingsDraft({ ...draft, ...patch });
    setDirty(true);
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: offboardingApproverConfigKeys.all });
  };

  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const requestClose = (nextOpen: boolean) => {
    if (!nextOpen && dirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onOpenChange(nextOpen);
  };

  const saveSettings = useMutation({
    mutationFn: async () => {
      if (!draft) throw new Error('Settings not loaded.');
      return offboardingApproverConfigApi.saveSettings({
        parallelApprovalEnabled: draft.parallelApprovalEnabled,
        departmentHeadAssignmentMethod: draft.departmentHeadAssignmentMethod,
        enableApprovalReminders: draft.enableApprovalReminders,
        firstReminderAfterHours: draft.firstReminderAfterHours,
        repeatReminderIntervalHours: draft.repeatReminderIntervalHours,
        maximumReminderCount: draft.maximumReminderCount,
        escalateToBackup: draft.escalateToBackup,
        escalateToHrOrSuperAdmin: draft.escalateToHrOrSuperAdmin,
        notifyInApp: draft.notifyInApp,
        notifyEmail: draft.notifyEmail,
      });
    },
    onSuccess: async (saved) => {
      notify.success('Approver configuration saved');
      setSettingsDraft(saved);
      setDirty(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not save settings'),
  });

  const saveDh = useMutation({
    mutationFn: async () => {
      const body = {
        departmentId: dhForm.departmentId,
        primaryApproverId: dhForm.primaryApproverId,
        backupApproverId: dhForm.backupApproverId || null,
        effectiveFrom: dhForm.effectiveFrom,
        effectiveTo: dhForm.effectiveTo || null,
        status: dhForm.status,
        remarks: dhForm.remarks || null,
      };
      if (editingDh) return offboardingApproverConfigApi.updateDepartmentHead(editingDh.id, body);
      return offboardingApproverConfigApi.createDepartmentHead(body);
    },
    onSuccess: async () => {
      notify.success('Department Head mapping saved');
      setDhOpen(false);
      setEditingDh(null);
      setDhForm(emptyDh());
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not save Department Head mapping'),
  });

  const saveHr = useMutation({
    mutationFn: async () => {
      const body = {
        coverageType: hrForm.coverageType,
        departmentId: hrForm.coverageType === 'SpecificDepartment' ? hrForm.departmentId : null,
        entityId: hrForm.coverageType === 'EmploymentEntity' ? hrForm.entityId : null,
        primaryApproverId: hrForm.primaryApproverId,
        backupApproverId: null,
        effectiveFrom: hrForm.effectiveFrom,
        effectiveTo: hrForm.effectiveTo || null,
        status: hrForm.status,
        remarks: hrForm.remarks || null,
      };
      if (editingHr) return offboardingApproverConfigApi.updateHrApprover(editingHr.id, body);
      return offboardingApproverConfigApi.createHrApprover(body);
    },
    onSuccess: async () => {
      notify.success('HR Approver mapping saved');
      setHrOpen(false);
      setEditingHr(null);
      setHrForm(emptyHr());
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not save HR Approver mapping'),
  });

  const runValidation = useMutation({
    mutationFn: offboardingApproverConfigApi.validate,
    onSuccess: (result) => {
      setValidation(result);
      notify.success('Configuration validation completed');
    },
    onError: (error) => notify.error(error, 'Validation failed'),
  });

  const selectedRoleCard = useMemo(
    () => (roles.data ?? []).find((row) => row.role === selectedRole) ?? null,
    [roles.data, selectedRole],
  );

  const goNext = () => {
    if (tabIndex < CONFIG_TABS.length - 1) setActiveTab(CONFIG_TABS[tabIndex + 1].id);
  };
  const goPrev = () => {
    if (tabIndex > 0) setActiveTab(CONFIG_TABS[tabIndex - 1].id);
  };

  const openDh = (row?: DeptHeadMapping) => {
    if (row) {
      setEditingDh(row);
      setDhForm({
        departmentId: row.departmentId,
        primaryApproverId: row.primaryApproverId,
        backupApproverId: row.backupApproverId ?? '',
        effectiveFrom: row.effectiveFrom,
        effectiveTo: row.effectiveTo ?? '',
        status: row.status === 'Expired' || row.status === 'Scheduled' ? 'Active' : row.status,
        remarks: row.remarks ?? '',
      });
    } else {
      setEditingDh(null);
      setDhForm(emptyDh());
    }
    setDhOpen(true);
  };

  const openHr = (row?: HrApproverMapping) => {
    if (row) {
      setEditingHr(row);
      setHrForm({
        coverageType: row.coverageType,
        departmentId: row.departmentId ?? '',
        entityId: row.entityId ?? '',
        primaryApproverId: row.primaryApproverId,
        backupApproverId: row.backupApproverId ?? '',
        effectiveFrom: row.effectiveFrom,
        effectiveTo: row.effectiveTo ?? '',
        status: row.status === 'Expired' || row.status === 'Scheduled' ? 'Active' : row.status,
        remarks: row.remarks ?? '',
      });
    } else {
      setEditingHr(null);
      setHrForm(emptyHr());
    }
    setHrOpen(true);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="flex h-full max-h-screen w-full flex-col overflow-hidden border-l border-border bg-card p-0 shadow-2xl focus:outline-none sm:max-w-xl md:max-w-3xl lg:max-w-[min(960px,70vw)]"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
            <div className="space-y-0.5 pr-4">
              <SheetTitle className="text-lg font-bold text-foreground">
                Approver Configuration
              </SheetTitle>
              <p className="text-xs text-muted-foreground">
                Configure Reporting Manager, Department Head and HR parallel resignation approvals.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => requestClose(false)}
              className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="relative shrink-0 border-b border-border bg-muted/30">
            <div className="flex items-center px-4 py-1">
              <div className="flex flex-1 items-center gap-5 overflow-x-auto [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden">
                {CONFIG_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'relative shrink-0 whitespace-nowrap border-b-2 py-2.5 text-xs font-semibold transition-colors',
                        isActive
                          ? 'border-primary text-primary'
                          : 'border-transparent text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={goNext}
                className="ml-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Next tab"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
            {settings.isError ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
                {getErrorMessage(settings.error)}
              </p>
            ) : null}

            {activeTab === 'parallel' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Parallel Approval Settings
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    When an employee submits a resignation request, the same request is assigned
                    simultaneously to the Reporting Manager, Department Head and HR. The overall
                    request becomes approved only after all three mandatory approvals are completed.
                  </p>
                </div>
                {!draft || settings.isLoading ? (
                  <LoadingState variant="rows" rows={4} />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ToggleField
                      label="Enable Parallel Approval"
                      value={draft.parallelApprovalEnabled}
                      onChange={(value) => patchSettings({ parallelApprovalEnabled: value })}
                    />
                    <ReadOnlyField label="Approval Mode" value="Parallel" />
                    <ReadOnlyField label="Reporting Manager" value="Mandatory" />
                    <ReadOnlyField label="Department Head" value="Mandatory" />
                    <ReadOnlyField label="HR Approver" value="Mandatory" />
                    <ReadOnlyField label="Overall Approval Rule" value="All Three Must Approve" />
                    <ReadOnlyField
                      label="Rejection Rule"
                      value="Any One Rejection Rejects the Request"
                    />
                    <ReadOnlyField label="Return Rule" value="Return for Correction" />
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label className="text-xs font-semibold">Department Head Assignment Method</Label>
                      <Select
                        value={draft.departmentHeadAssignmentMethod}
                        onValueChange={(value) =>
                          patchSettings({ departmentHeadAssignmentMethod: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DH_METHODS.map((method) => (
                            <SelectItem key={method.value} value={method.value}>
                              {method.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
                      Duplicate Approver Policy: Require distinct approvers through authorized
                      reassignment. Mapping changes apply to new cases only.
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'roles' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Approval Roles</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Three mandatory parallel responsibilities for every resignation request.
                  </p>
                </div>
                <div className="grid gap-3">
                  {(roles.data ?? []).map((role: ApproverRoleCard) => (
                    <button
                      key={role.role}
                      type="button"
                      onClick={() => setSelectedRole(role.role)}
                      className={cn(
                        'rounded-xl border p-4 text-left transition',
                        selectedRole === role.role
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border hover:border-primary/40',
                      )}
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <Users className="size-4 text-primary" />
                        <span className="text-sm font-semibold">{role.title}</span>
                        <StatusBadge
                          label={role.assignmentMode === 'SystemDerived' ? 'System Derived' : 'Configured'}
                          tone={role.assignmentMode === 'SystemDerived' ? 'info' : 'success'}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{role.approverSource}</p>
                      <p className="mt-2 text-[12px] text-muted-foreground">{role.description}</p>
                      {role.role === 'DepartmentHead' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3 text-xs"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActiveTab('dept-heads');
                          }}
                        >
                          Manage Mapping
                        </Button>
                      ) : null}
                      {role.role === 'HrApprover' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3 text-xs"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActiveTab('hr-approvers');
                          }}
                        >
                          Manage HR Mapping
                        </Button>
                      ) : null}
                    </button>
                  ))}
                </div>
                {selectedRoleCard ? (
                  <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <div className="font-medium">{selectedRoleCard.title}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{selectedRoleCard.description}</p>
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === 'dept-heads' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Department Head Mapping
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Effective-dated Department Head assignments for parallel approval.
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => openDh()} className="text-xs">
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Assign Department Head
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Input
                    className="max-w-xs"
                    placeholder="Search department or head"
                    value={dhSearch}
                    onChange={(event) => setDhSearch(event.target.value)}
                  />
                  <Select value={dhStatus} onValueChange={setDhStatus}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All statuses</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {deptHeads.isError ? (
                  <p className="text-sm text-destructive">{getErrorMessage(deptHeads.error)}</p>
                ) : deptHeads.isLoading ? (
                  <LoadingState variant="rows" rows={3} />
                ) : (deptHeads.data ?? []).length === 0 ? (
                  <EmptyState
                    title="No Department Head mappings"
                    description="Assign a Department Head to each department."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="min-w-full text-xs">
                      <thead className="bg-muted/40 text-left text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Department</th>
                          <th className="px-3 py-2">Department Head</th>
                          <th className="px-3 py-2">Employee ID</th>
                          <th className="px-3 py-2">Designation</th>
                          <th className="px-3 py-2">Backup</th>
                          <th className="px-3 py-2">Effective</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(deptHeads.data ?? []).map((row) => (
                          <tr key={row.id} className="border-t border-border">
                            <td className="px-3 py-2">{row.departmentName}</td>
                            <td className="px-3 py-2">{row.primaryApproverName}</td>
                            <td className="px-3 py-2">{row.primaryEmployeeCode}</td>
                            <td className="px-3 py-2">{row.primaryDesignation || '—'}</td>
                            <td className="px-3 py-2">{row.backupApproverName || '—'}</td>
                            <td className="whitespace-nowrap px-3 py-2">
                              {dayLabel(row.effectiveFrom)}
                              {row.effectiveTo ? ` → ${dayLabel(row.effectiveTo)}` : ''}
                            </td>
                            <td className="px-3 py-2">
                              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Button type="button" size="sm" variant="ghost" onClick={() => openDh(row)}>
                                Edit
                              </Button>
                              {row.status === 'Active' ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    offboardingApproverConfigApi
                                      .deactivateDepartmentHead(row.id, 'Deactivated from drawer')
                                      .then(async () => {
                                        notify.success('Mapping deactivated');
                                        await refresh();
                                      })
                                      .catch((error) => notify.error(error, 'Deactivate failed'))
                                  }
                                >
                                  Deactivate
                                </Button>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'hr-approvers' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      HR Approver Mapping
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Coverage-based HR approval assignments for resignation requests.
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => openHr()} className="text-xs">
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Assign HR Approver
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Input
                    className="max-w-xs"
                    placeholder="Search HR approver or coverage"
                    value={hrSearch}
                    onChange={(event) => setHrSearch(event.target.value)}
                  />
                  <Select value={hrStatus} onValueChange={setHrStatus}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All statuses</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {hrApprovers.isError ? (
                  <p className="text-sm text-destructive">{getErrorMessage(hrApprovers.error)}</p>
                ) : hrApprovers.isLoading ? (
                  <LoadingState variant="rows" rows={3} />
                ) : (hrApprovers.data ?? []).length === 0 ? (
                  <EmptyState
                    title="No HR Approver mappings"
                    description="Add All Departments or specific coverage."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="min-w-full text-xs">
                      <thead className="bg-muted/40 text-left text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Coverage</th>
                          <th className="px-3 py-2">Department / Entity</th>
                          <th className="px-3 py-2">HR Approver</th>
                          <th className="px-3 py-2">Employee ID</th>
                          <th className="px-3 py-2">Effective</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(hrApprovers.data ?? []).map((row) => (
                          <tr key={row.id} className="border-t border-border">
                            <td className="px-3 py-2">{row.coverageType}</td>
                            <td className="px-3 py-2">{row.departmentName || row.entityName || 'All'}</td>
                            <td className="px-3 py-2">{row.primaryApproverName}</td>
                            <td className="px-3 py-2">{row.primaryEmployeeCode}</td>
                            <td className="whitespace-nowrap px-3 py-2">
                              {dayLabel(row.effectiveFrom)}
                              {row.effectiveTo ? ` → ${dayLabel(row.effectiveTo)}` : ''}
                            </td>
                            <td className="px-3 py-2">
                              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Button type="button" size="sm" variant="ghost" onClick={() => openHr(row)}>
                                Edit
                              </Button>
                              {row.status === 'Active' ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    offboardingApproverConfigApi
                                      .deactivateHrApprover(row.id, 'Deactivated from drawer')
                                      .then(async () => {
                                        notify.success('HR mapping deactivated');
                                        await refresh();
                                      })
                                      .catch((error) => notify.error(error, 'Deactivate failed'))
                                  }
                                >
                                  Deactivate
                                </Button>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'validation' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Approver Validation
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Check whether parallel approval can be resolved for all departments.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={runValidation.isPending}
                    onClick={() => runValidation.mutate()}
                    className="text-xs"
                  >
                    <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                    {runValidation.isPending ? 'Validating…' : 'Run Validation'}
                  </Button>
                </div>
                {validation ? (
                  <div className="space-y-3">
                    <div
                      className={cn(
                        'rounded-xl border px-3 py-2 text-sm font-medium',
                        validation.configurationConflicts === 0
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-destructive/40 bg-destructive/10 text-destructive',
                      )}
                    >
                      Configuration Status:{' '}
                      {validation.configurationConflicts === 0 ? 'Ready' : 'Needs attention'}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Metric label="Total departments" value={validation.totalDepartments} />
                      <Metric label="Fully configured" value={validation.fullyConfiguredDepartments} />
                      <Metric label="Incomplete" value={validation.incompleteDepartments} />
                      <Metric label="Conflicts" value={validation.configurationConflicts} />
                    </div>
                    {(validation.issues ?? []).length === 0 ? (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
                        <CheckCircle2 className="size-4 text-emerald-600" />
                        Configuration can support the parallel approval workflow.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {validation.issues.map((issue, index) => (
                          <div
                            key={`${issue.code}-${index}`}
                            className="flex items-start gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-800"
                          >
                            <AlertTriangle
                              className={cn(
                                'mt-0.5 size-4',
                                issue.severity === 'Error' ? 'text-destructive' : 'text-amber-500',
                              )}
                            />
                            <div>
                              <div className="font-medium">
                                {issue.category} · {issue.severity}
                              </div>
                              <div className="text-xs text-muted-foreground">{issue.message}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Run validation to check missing Department Heads, HR coverage, inactive
                    approvers and expired mappings.
                  </p>
                )}
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Approval Notification Settings
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    All three approvers receive the initial resignation notification simultaneously.
                    Reminders never auto-approve.
                  </p>
                </div>
                {!draft ? (
                  <LoadingState variant="rows" rows={3} />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ToggleField
                      label="Enable Email Notifications"
                      value={draft.notifyEmail}
                      onChange={(value) => patchSettings({ notifyEmail: value })}
                    />
                    <ToggleField
                      label="Enable In-App Notifications"
                      value={draft.notifyInApp}
                      onChange={(value) => patchSettings({ notifyInApp: value })}
                    />
                    <ToggleField
                      label="Enable Approval Reminders"
                      value={draft.enableApprovalReminders}
                      onChange={(value) => patchSettings({ enableApprovalReminders: value })}
                    />
                    <ToggleField
                      label="Backup Escalation"
                      value={draft.escalateToBackup}
                      onChange={(value) => patchSettings({ escalateToBackup: value })}
                    />
                    <ToggleField
                      label="Super Admin / HR Escalation"
                      value={draft.escalateToHrOrSuperAdmin}
                      onChange={(value) => patchSettings({ escalateToHrOrSuperAdmin: value })}
                    />
                    <NumberField
                      label="First Reminder After (hours)"
                      value={draft.firstReminderAfterHours}
                      onChange={(value) => patchSettings({ firstReminderAfterHours: value })}
                    />
                    <NumberField
                      label="Repeat Reminder Interval (hours)"
                      value={draft.repeatReminderIntervalHours}
                      onChange={(value) => patchSettings({ repeatReminderIntervalHours: value })}
                    />
                    <NumberField
                      label="Maximum Reminder Count"
                      value={draft.maximumReminderCount}
                      onChange={(value) => patchSettings({ maximumReminderCount: value })}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between border-t border-border bg-card px-6 py-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => requestClose(false)}
              disabled={saveSettings.isPending}
              className="text-xs"
            >
              Cancel
            </Button>
            <div className="flex items-center gap-2.5">
              {activeTab !== 'parallel' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={goPrev}
                  disabled={saveSettings.isPending}
                  className="text-xs"
                >
                  <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Previous
                </Button>
              ) : null}
              {isLastTab ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={saveSettings.isPending || !draft}
                  onClick={() => saveSettings.mutate()}
                  className="h-9 rounded-lg px-5 text-xs font-medium"
                >
                  {saveSettings.isPending ? 'Saving…' : 'Save Changes'}
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saveSettings.isPending || !draft || !dirty}
                    onClick={() => saveSettings.mutate()}
                    className="text-xs"
                  >
                    {saveSettings.isPending ? 'Saving…' : 'Save Changes'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={goNext}
                    className="flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-medium"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Nested mapping right drawers */}
      <Sheet open={dhOpen} onOpenChange={setDhOpen}>
        <SheetContent
          side="right"
          className="flex h-full max-h-screen w-full flex-col overflow-hidden border-l border-border bg-card p-0 shadow-2xl sm:max-w-lg"
        >
          <div className="shrink-0 border-b border-border px-6 py-4">
            <SheetTitle className="text-base font-bold text-foreground">
              {editingDh ? 'Edit Department Head' : 'Add Department Head'}
            </SheetTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Assign an effective-dated Department Head for parallel resignation approval.
            </p>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <SelectField
              label="Department"
              value={dhForm.departmentId}
              onChange={(value) => setDhForm((current) => ({ ...current, departmentId: value }))}
              options={(lookups.data?.departments ?? []).map((row) => ({
                value: row.id,
                label: row.code ? `${row.name} (${row.code})` : row.name,
              }))}
            />
            <SelectField
              label="Department Head"
              value={dhForm.primaryApproverId}
              onChange={(value) => setDhForm((current) => ({ ...current, primaryApproverId: value }))}
              options={(lookups.data?.employees ?? []).map((row) => ({
                value: row.id,
                label: `${row.name} · ${row.employeeCode}`,
              }))}
            />
            <SelectField
              label="Backup Department Head"
              value={dhForm.backupApproverId || '__none'}
              onChange={(value) =>
                setDhForm((current) => ({
                  ...current,
                  backupApproverId: value === '__none' ? '' : value,
                }))
              }
              options={[
                { value: '__none', label: 'None' },
                ...(lookups.data?.employees ?? []).map((row) => ({
                  value: row.id,
                  label: `${row.name} · ${row.employeeCode}`,
                })),
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Effective From</Label>
                <Input
                  type="date"
                  value={dhForm.effectiveFrom}
                  onChange={(event) =>
                    setDhForm((current) => ({ ...current, effectiveFrom: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Effective To</Label>
                <Input
                  type="date"
                  value={dhForm.effectiveTo}
                  onChange={(event) =>
                    setDhForm((current) => ({ ...current, effectiveTo: event.target.value }))
                  }
                />
              </div>
            </div>
            <SelectField
              label="Status"
              value={dhForm.status}
              onChange={(value) => setDhForm((current) => ({ ...current, status: value }))}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
            />
            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Textarea
                value={dhForm.remarks}
                onChange={(event) => setDhForm((current) => ({ ...current, remarks: event.target.value }))}
                rows={3}
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => setDhOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saveDh.isPending || !dhForm.departmentId || !dhForm.primaryApproverId}
              onClick={() => saveDh.mutate()}
            >
              {saveDh.isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={hrOpen} onOpenChange={setHrOpen}>
        <SheetContent
          side="right"
          className="flex h-full max-h-screen w-full flex-col overflow-hidden border-l border-border bg-card p-0 shadow-2xl sm:max-w-lg"
        >
          <div className="shrink-0 border-b border-border px-6 py-4">
            <SheetTitle className="text-base font-bold text-foreground">
              {editingHr ? 'Edit HR Approver' : 'Add HR Approver'}
            </SheetTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Configure coverage-based HR approval for resignation requests.
            </p>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <SelectField
              label="Coverage Type"
              value={hrForm.coverageType}
              onChange={(value) => setHrForm((current) => ({ ...current, coverageType: value }))}
              options={COVERAGE.map((row) => ({ value: row.value, label: row.label }))}
            />
            {hrForm.coverageType === 'SpecificDepartment' ? (
              <SelectField
                label="Department"
                value={hrForm.departmentId}
                onChange={(value) => setHrForm((current) => ({ ...current, departmentId: value }))}
                options={(lookups.data?.departments ?? []).map((row) => ({
                  value: row.id,
                  label: row.name,
                }))}
              />
            ) : null}
            {hrForm.coverageType === 'EmploymentEntity' ? (
              <SelectField
                label="Entity"
                value={hrForm.entityId}
                onChange={(value) => setHrForm((current) => ({ ...current, entityId: value }))}
                options={(lookups.data?.companies ?? []).map((row) => ({
                  value: row.id,
                  label: row.name,
                }))}
              />
            ) : null}
            <SelectField
              label="HR Approver"
              value={hrForm.primaryApproverId}
              onChange={(value) => setHrForm((current) => ({ ...current, primaryApproverId: value }))}
              options={(lookups.data?.employees ?? []).map((row) => ({
                value: row.id,
                label: `${row.name} · ${row.employeeCode}`,
              }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Effective From</Label>
                <Input
                  type="date"
                  value={hrForm.effectiveFrom}
                  onChange={(event) =>
                    setHrForm((current) => ({ ...current, effectiveFrom: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Effective To</Label>
                <Input
                  type="date"
                  value={hrForm.effectiveTo}
                  onChange={(event) =>
                    setHrForm((current) => ({ ...current, effectiveTo: event.target.value }))
                  }
                />
              </div>
            </div>
            <SelectField
              label="Status"
              value={hrForm.status}
              onChange={(value) => setHrForm((current) => ({ ...current, status: value }))}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
            />
            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Textarea
                value={hrForm.remarks}
                onChange={(event) => setHrForm((current) => ({ ...current, remarks: event.target.value }))}
                rows={3}
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => setHrOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saveHr.isPending || !hrForm.primaryApproverId}
              onClick={() => saveHr.mutate()}
            >
              {saveHr.isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={discardConfirmOpen} onOpenChange={setDiscardConfirmOpen}>
        <AlertDialogContent className="border-border bg-card sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-base text-foreground">
              <AlertTriangle className="size-4 text-primary" />
              Unsaved changes
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              You have unsaved changes in Approver Configuration. Discard them and close?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel className="h-8 text-xs">Keep editing</AlertDialogCancel>
            <AlertDialogAction
              className="h-8 text-xs"
              onClick={() => {
                setDiscardConfirmOpen(false);
                setDirty(false);
                onOpenChange(false);
              }}
            >
              Discard &amp; close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-medium">{value}</div>
    </div>
  );
}

function ToggleField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
      <span>{label}</span>
      <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold">{label}</Label>
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
