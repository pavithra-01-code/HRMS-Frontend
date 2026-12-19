import { useQuery } from '@tanstack/react-query';

import { downloadPayslip, payslipApi, payslipKeys } from '@/services/hrms/payslips';
import { notify } from '@/services/notification/toast.service';

export function useEssPayslips(year: number) {
  return useQuery({
    queryKey: payslipKeys.list(year),
    queryFn: () => payslipApi.list(year),
  });
}

export async function essDownloadPayslip(id: string, label?: string) {
  try {
    await downloadPayslip(id);
    notify.success(label ? `${label} downloaded` : 'Payslip downloaded');
  } catch (error) {
    notify.error(error, 'Download failed');
  }
}
