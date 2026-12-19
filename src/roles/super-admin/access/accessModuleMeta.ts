import {
  Activity,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HandCoins,
  Headphones,
  LayoutDashboard,
  Lock,
  LogOut,
  Monitor,
  Package,
  Settings2,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

/** Map backend permission.module labels to icons used in Access Configuration. */
const MODULE_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Approvals: ClipboardCheck,
  Employees: Users,
  Employee: Users,
  Organisation: Building2,
  Organization: Building2,
  Documents: FileText,
  Document: FileText,
  Recruitment: Briefcase,
  Onboarding: UserPlus,
  'Global Onboarding': UserPlus,
  Offboarding: LogOut,
  Attendance: Activity,
  EMS: Monitor,
  Shifts: CalendarDays,
  Leave: CalendarDays,
  Holidays: CalendarDays,
  Payroll: Wallet,
  'India Payroll': Wallet,
  'Global Payroll': Wallet,
  'Loans & Advances': HandCoins,
  Loan: HandCoins,
  Performance: BadgeCheck,
  Learning: GraduationCap,
  Engagement: Sparkles,
  Helpdesk: Headphones,
  'Help Desk': Headphones,
  Communications: FileText,
  Reports: ChartColumn,
  Analytics: ChartColumn,
  Billing: Wallet,
  Integrations: Settings2,
  Customisation: Settings2,
  Customization: Settings2,
  'Access control': Shield,
  Access: Shield,
  'Access Control': Shield,
  Audit: Lock,
  Privacy: Lock,
  AI: Sparkles,
  System: Settings2,
  Settings: Settings2,
  Assets: Package,
  Security: Lock,
  Other: Settings2,
  Others: Settings2,
};

export function moduleIcon(module: string): LucideIcon {
  return MODULE_ICONS[module] ?? Settings2;
}

export function roleIcon(roleName: string): LucideIcon {
  const name = roleName.toLowerCase();
  if (name.includes('super')) return Shield;
  if (name.includes('hr')) return Users;
  if (name.includes('finance') || name.includes('payroll')) return Wallet;
  if (name.includes('manager') || name.includes('reporting')) return Briefcase;
  if (name.includes('asset')) return Package;
  if (name.includes('member') || name.includes('employee')) return Users;
  return Shield;
}

/** Prefer a stable module sort that matches the HRMS product map, then A–Z. */
const MODULE_ORDER = [
  'Dashboard',
  'Approvals',
  'Employees',
  'Employee',
  'Organisation',
  'Organization',
  'Documents',
  'Document',
  'Recruitment',
  'Onboarding',
  'Global Onboarding',
  'Offboarding',
  'Attendance',
  'EMS',
  'Shifts',
  'Leave',
  'Holidays',
  'Payroll',
  'India Payroll',
  'Global Payroll',
  'Loans & Advances',
  'Loan',
  'Performance',
  'Learning',
  'Engagement',
  'Helpdesk',
  'Help Desk',
  'Communications',
  'Reports',
  'Analytics',
  'Billing',
  'Integrations',
  'Customisation',
  'Customization',
  'Access control',
  'Access Control',
  'Access',
  'Audit',
  'Privacy',
  'AI',
  'Assets',
  'Security',
  'System',
  'Settings',
];

export function sortModules(modules: string[]): string[] {
  return [...modules].sort((a, b) => {
    const ai = MODULE_ORDER.indexOf(a);
    const bi = MODULE_ORDER.indexOf(b);
    const aRank = ai === -1 ? 999 : ai;
    const bRank = bi === -1 ? 999 : bi;
    if (aRank !== bRank) return aRank - bRank;
    return a.localeCompare(b);
  });
}

const SENSITIVE_CODE_PARTS = [
  'security.',
  'access.',
  'payroll.',
  'salary',
  'audit.',
  'integration',
  'privacy.',
  'loan.manage',
  'loan.disburse',
  'employee.view-salary',
];

export function isSensitivePermission(code: string): boolean {
  const lower = code.toLowerCase();
  return SENSITIVE_CODE_PARTS.some((part) => lower.includes(part));
}
