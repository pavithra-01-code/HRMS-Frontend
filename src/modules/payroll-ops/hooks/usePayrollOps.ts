import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  payrollAdminApi,
  payrollAdminKeys,
  type SavePayrollRun,
} from '@/services/hrms/payrollAdmin';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type SaveAdjustment,
  type SaveMapping,
  type SaveStructure,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

export type PayrollRunAction =
  | 'process'
  | 'verify'
  | 'finance'
  | 'lock'
  | 'release'
  | 'cancel';

export function usePayrollAccess() {
  return useQuery({
    queryKey: [...payrollAdminKeys.all, 'access'] as const,
    queryFn: payrollAdminApi.access,
  });
}

export function usePayrollDashboard() {
  return useQuery({
    queryKey: payrollAdminKeys.dashboard,
    queryFn: payrollAdminApi.dashboard,
  });
}

export function usePayrollDashboardLock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => payrollAdminApi.lock(),
    onSuccess: async () => {
      notify.success('Payroll period lock requested');
      await queryClient.invalidateQueries({ queryKey: payrollAdminKeys.dashboard });
    },
    onError: (error) => notify.error(error, 'Could not lock period'),
  });
}

export function usePayrollLookups() {
  return useQuery({
    queryKey: payrollAdminKeys.lookups,
    queryFn: payrollAdminApi.lookups,
  });
}

export function usePayrollRunKpis() {
  return useQuery({
    queryKey: payrollAdminKeys.kpis,
    queryFn: payrollAdminApi.runKpis,
  });
}

export function usePayrollRuns(filters: Record<string, string | undefined>) {
  return useQuery({
    queryKey: payrollAdminKeys.runs(filters),
    queryFn: () => payrollAdminApi.runs(filters),
  });
}

export function usePayrollRun(id: string | null) {
  return useQuery({
    queryKey: payrollAdminKeys.run(id ?? ''),
    queryFn: () => payrollAdminApi.run(id as string),
    enabled: Boolean(id),
  });
}

export function useSavePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SavePayrollRun & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollAdminApi.update(id, dto) : payrollAdminApi.create(dto);
    },
    onSuccess: async () => {
      notify.success('Payroll run saved');
      await queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save run'),
  });
}

async function runAction(id: string, mode: PayrollRunAction) {
  switch (mode) {
    case 'process':
      return payrollAdminApi.process(id);
    case 'verify':
      return payrollAdminApi.verifyHr(id);
    case 'finance':
      return payrollAdminApi.approveFinance(id);
    case 'lock':
      return payrollAdminApi.lockRun(id);
    case 'release':
      return payrollAdminApi.release(id);
    case 'cancel':
      return payrollAdminApi.cancel(id);
    default:
      throw new Error(`Unknown payroll action: ${mode}`);
  }
}

const ACTION_LABEL: Record<PayrollRunAction, string> = {
  process: 'Payroll processed',
  verify: 'HR verified',
  finance: 'Finance approved',
  lock: 'Period locked',
  release: 'Payslips released',
  cancel: 'Run cancelled',
};

export function usePayrollRunAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, mode }: { id: string; mode: PayrollRunAction }) => runAction(id, mode),
    onSuccess: async (_data, variables) => {
      notify.success(ACTION_LABEL[variables.mode]);
      await queryClient.invalidateQueries({ queryKey: payrollAdminKeys.all });
    },
    onError: (error) => notify.error(error, 'Payroll action failed'),
  });
}

export function usePayrollPayslips(filters: Record<string, string | undefined>) {
  return useQuery({
    queryKey: payrollAdminKeys.payslips(filters),
    queryFn: () => payrollAdminApi.payslips(filters),
  });
}

export function usePayrollAudit(filters: Record<string, string | undefined>) {
  return useQuery({
    queryKey: payrollAdminKeys.audit(filters),
    queryFn: () => payrollAdminApi.audit(filters),
  });
}

export function usePayrollMonthly(filters: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: payrollAdminKeys.monthly(filters),
    queryFn: () => payrollAdminApi.monthly(filters),
  });
}

export function usePayrollSetupLookups() {
  return useQuery({
    queryKey: payrollSetupKeys.lookups,
    queryFn: payrollSetupApi.lookups,
  });
}

export function useSaveStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveStructure & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollSetupApi.updateStructure(id, dto) : payrollSetupApi.createStructure(dto);
    },
    onSuccess: async () => {
      notify.success('Salary structure saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save structure'),
  });
}

export function useSaveMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveMapping & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollSetupApi.updateMapping(id, dto) : payrollSetupApi.createMapping(dto);
    },
    onSuccess: async () => {
      notify.success('Salary mapping saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save mapping'),
  });
}

export function useSaveAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveAdjustment) => payrollSetupApi.createAdjustment(body),
    onSuccess: async () => {
      notify.success('Adjustment created');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not create adjustment'),
  });
}

export function useApproveAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => payrollSetupApi.approveAdjustment(id),
    onSuccess: async () => {
      notify.success('Adjustment approved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not approve adjustment'),
  });
}
