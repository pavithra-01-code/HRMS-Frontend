import type { ID } from '@/types/common/common.types';

import type {
  BankFileFormat,
  CalculationType,
  ComponentType,
  GradeCode,
  LwfFrequency,
  PayDayRule,
  PayslipPassword,
  PfMode,
  TaxRegime,
} from '../constants/payroll.constants';

export interface SalaryComponent {
  id: ID;
  name: string;
  code: string;
  type: ComponentType;
  calculation: CalculationType;
  /** Rupees a month for FIXED, a percentage otherwise; informational for FORMULA. */
  value: number;
  /** How a FORMULA component is worked out, in words. */
  formula?: string;
  taxable: boolean;
  pfApplicable: boolean;
  onPayslip: boolean;
  /** Required by law; its rate comes from the Statutory tab. */
  statutory: boolean;
  active: boolean;
}

export type SalaryComponentPayload = Omit<SalaryComponent, 'id' | 'statutory'>;

export interface SalaryStructure {
  id: ID;
  name: string;
  gradeFrom: GradeCode;
  gradeTo: GradeCode;
  basicPercentOfCtc: number;
  hraPercentOfBasic: number;
  pfMode: PfMode;
  employees: number;
}

export type SalaryStructurePayload = Omit<SalaryStructure, 'id' | 'employees'>;

export interface PtSlab {
  /** Monthly gross from (inclusive). */
  from: number;
  /** Monthly gross up to (inclusive); open-ended when absent. */
  to?: number;
  amount: number;
}

export interface StatePtSlabs {
  state: string;
  slabs: PtSlab[];
  /** e.g. "₹300 in February" for Maharashtra. */
  note?: string;
}

export interface StatutorySettings {
  pf: {
    enabled: boolean;
    employeeRate: number;
    employerRate: number;
    wageCeiling: number;
    vpfAllowed: boolean;
    adminChargesRate: number;
  };
  esi: {
    enabled: boolean;
    employeeRate: number;
    employerRate: number;
    wageCeiling: number;
  };
  pt: { enabled: boolean; slabs: StatePtSlabs[] };
  lwf: {
    enabled: boolean;
    employeeContribution: number;
    employerContribution: number;
    frequency: LwfFrequency;
  };
  tds: {
    defaultRegime: TaxRegime;
    allowRegimeChange: boolean;
    standardDeduction: number;
  };
  gratuity: {
    enabled: boolean;
    eligibilityYears: number;
    ceiling: number;
    includeInCtc: boolean;
  };
}

export type StatutoryPayload = Omit<StatutorySettings, 'pt'> & {
  pt: Pick<StatutorySettings['pt'], 'enabled'>;
};

export interface PaySchedule {
  payDayRule: PayDayRule;
  /** Used with FIXED_DAY. */
  payDay: number;
  attendanceCutoffDay: number;
  lockAfterApproval: boolean;
  lockInputsAtCutoff: boolean;
  payslipPassword: PayslipPassword;
  bankFileFormat: BankFileFormat;
}

export interface PayrollConfigMeta {
  updatedAt: string;
  updatedBy: string;
}

export interface PayrollConfig {
  components: SalaryComponent[];
  structures: SalaryStructure[];
  statutory: StatutorySettings & PayrollConfigMeta;
  schedule: PaySchedule & PayrollConfigMeta;
}
