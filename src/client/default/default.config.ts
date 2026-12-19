import logoMarkUrl from '@/assets/images/brand/aetram-icon.png';
import logoUrl from '@/assets/images/brand/aetram-logo.png';
import attendanceSlide from '@/assets/images/login/login-attendance.jpg';
import leavePayrollSlide from '@/assets/images/login/login-leave-payroll.jpg';
import workforceSlide from '@/assets/images/login/login-workforce.jpg';
import { ROLE_DASHBOARD_LAYOUTS, ROLE_NAVIGATION_LAYOUTS } from '@/roles/roleRegistry';
import type { ClientConfig } from '@/types/client/client.types';

/** Baseline product configuration. Every client starts here and overrides only what differs. */
export const defaultClientConfig: ClientConfig = {
  clientId: 'default',

  branding: {
    companyName: 'Aetram',
    productName: 'Aetram HRMS',
    logo: { light: logoUrl, mark: logoMarkUrl },
    favicon: logoMarkUrl,
    theme: 'default',
  },

  loginScreen: {
    variant: 'split',
    tagline: 'People · Process · Performance',
    ssoProviders: [],
    slides: [
      {
        image: workforceSlide,
        eyebrow: 'AETRAM HRMS',
        title: 'One Platform for Your Workforce',
        description: 'People · Process · Performance',
      },
      {
        image: attendanceSlide,
        eyebrow: 'WORKFORCE OPS',
        title: 'Attendance, Leave & Payroll',
        description: 'Smarter HR Operations',
      },
      {
        image: leavePayrollSlide,
        eyebrow: 'SECURE ACCESS',
        title: 'Role-Based HR Control',
        description: 'Trusted · Secure · Unified',
      },
    ],
  },

  modules: {},
  featureFlags: {},

  /** Role sidebars are defined in src/roles/<role>/; clients override them per role. */
  navigation: { layouts: ROLE_NAVIGATION_LAYOUTS },

  /** Role home widgets are defined in src/roles/<role>/; clients override them per role. */
  dashboard: { layouts: ROLE_DASHBOARD_LAYOUTS },

  fields: {},
  customFields: {},
  tables: {},

  workflows: {
    leaveApproval: { levels: ['TEAM_LEAD', 'MANAGER', 'HR_ADMIN'], allowCancelAfterApproval: true },
    expenseApproval: { levels: ['TEAM_LEAD', 'MANAGER'] },
    attendanceRegularization: { levels: ['TEAM_LEAD'], maxPerMonth: 3 },
  },

  locale: {
    language: 'en-IN',
    dateFormat: 'dd MMM yyyy',
    timeFormat: 'HH:mm',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    numberLocale: 'en-IN',
    weekStartsOn: 1,
    fiscalYearStartMonth: 4,
  },
};
