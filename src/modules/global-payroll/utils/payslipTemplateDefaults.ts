import type {
  GlobalPayrollPayslipField,
  GlobalPayrollPayslipSection,
  GlobalPayrollPayslipTemplateLayout,
} from '@/services/hrms/globalPayroll';

function field(
  bindingKey: string,
  label: string,
  order: number,
  required = false,
  type = 'Text',
): GlobalPayrollPayslipField {
  return {
    id: crypto.randomUUID().replace(/-/g, ''),
    bindingKey,
    label,
    order,
    visible: true,
    required,
    format: {
      type,
      decimalPrecision: type === 'Currency' || type === 'Number' ? 2 : null,
      dateFormat: type === 'Date' ? 'dd-MMM-yyyy' : null,
      showCurrencySymbol: type === 'Currency',
    },
    style: {},
  };
}

function section(
  type: string,
  title: string,
  order: number,
  displayType: string,
  dataSource: string,
  fields: GlobalPayrollPayslipField[],
  extras?: Partial<GlobalPayrollPayslipSection>,
): GlobalPayrollPayslipSection {
  return {
    id: crypto.randomUUID().replace(/-/g, ''),
    type,
    title,
    visible: true,
    order,
    displayType,
    columns: ['name', 'amount'],
    showTotal: Boolean(extras?.showTotal),
    showCurrency: Boolean(extras?.showCurrency),
    totalLabel: extras?.totalLabel ?? null,
    dataSource,
    pageBreakBefore: false,
    style: extras?.style ?? {},
    fields,
  };
}

export function createDefaultPayslipLayout(): GlobalPayrollPayslipTemplateLayout {
  return {
    schemaVersion: 'v1',
    pageSize: 'A4',
    orientation: 'Portrait',
    sections: [
      section('CompanyHeader', 'Company', 0, 'Grid', 'None', [
        field('Company.Name', 'Company Name', 0, true),
        field('LegalEntity.Name', 'Legal Entity', 1, true),
        field('LegalEntity.Address', 'Registered Address', 2),
      ]),
      section('Employee', 'Employee Details', 1, 'Grid', 'None', [
        field('Employee.Name', 'Employee Name', 0, true),
        field('Employee.Code', 'Employee Code', 1, true),
        field('Employee.Designation', 'Designation', 2),
        field('Employee.Department', 'Department', 3),
        field('Employee.JoiningDate', 'Joining Date', 4, false, 'Date'),
      ]),
      section('Payroll', 'Payroll Details', 2, 'Grid', 'None', [
        field('PayrollRun.Period', 'Pay Period', 0, true),
        field('PayrollRun.PayDate', 'Pay Date', 1, true, 'Date'),
        field('PayrollRun.Currency', 'Currency', 2, true),
        field('PayrollRun.Frequency', 'Pay Frequency', 3),
        field('PayrollRun.Reference', 'Payroll Reference', 4),
      ]),
      section('Attendance', 'Attendance Summary', 3, 'Grid', 'None', [
        field('AttendanceSnapshot.WorkingDays', 'Working Days', 0, false, 'Number'),
        field('AttendanceSnapshot.PresentDays', 'Present Days', 1, false, 'Number'),
        field('AttendanceSnapshot.PaidLeaveDays', 'Paid Leave', 2, false, 'Number'),
        field('AttendanceSnapshot.LopDays', 'LOP', 3, false, 'Number'),
      ]),
      section(
        'Earnings',
        'Earnings',
        4,
        'Table',
        'Earnings',
        [field('PayrollTotals.GrossPay', 'Gross Pay', 0, true, 'Currency')],
        { showTotal: true, showCurrency: true, totalLabel: 'Total Earnings' },
      ),
      section(
        'Deductions',
        'Deductions',
        5,
        'Table',
        'Deductions',
        [field('PayrollTotals.TotalEmployeeDeductions', 'Total Deductions', 0, true, 'Currency')],
        { showTotal: true, showCurrency: true, totalLabel: 'Total Deductions' },
      ),
      section('Summary', 'Summary', 6, 'Grid', 'None', [
        field('PayrollTotals.GrossPay', 'Gross Pay', 0, true, 'Currency'),
        field('PayrollTotals.TotalEmployeeDeductions', 'Total Deductions', 1, true, 'Currency'),
        field('PayrollTotals.NetPay', 'Net Pay', 2, true, 'Currency'),
        field('PayrollTotals.AmountInWords', 'Amount in Words', 3),
      ]),
      section('Footer', 'Footer', 7, 'List', 'None', [
        field('Company.FooterNote', 'Notes', 0),
      ]),
    ],
  };
}
