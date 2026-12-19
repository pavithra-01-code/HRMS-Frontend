import type { ClientOverride } from '@/types/client/client.types';

import logoMarkUrl from './assets/logo-mark.svg';
import logoUrl from './assets/logo.svg';

/** Example client: only the differences from src/client/default/default.config.ts. */
export const acmeConfig: ClientOverride['config'] = {
  clientId: 'acme',

  branding: {
    companyName: 'Acme Manufacturing Ltd.',
    productName: 'Acme People',
    logo: { light: logoUrl, mark: logoMarkUrl },
    favicon: logoMarkUrl,
    theme: 'emerald',
  },

  loginScreen: {
    variant: 'split',
    tagline: 'Safety first. People always.',
  },

  modules: {
    employee: { enabled: true, label: 'Workforce' },
  },

  featureFlags: {
    bulkEmployeeImport: false,
  },

  fields: {
    employee: {
      bloodGroup: { enabled: false },
      personalEmail: { enabled: true, required: true, label: 'Personal email' },
    },
  },

  customFields: {
    employee: [
      {
        key: 'uniformSize',
        label: 'Uniform size',
        section: 'job',
        type: 'select',
        required: true,
        options: [
          { value: 'S', label: 'Small' },
          { value: 'M', label: 'Medium' },
          { value: 'L', label: 'Large' },
          { value: 'XL', label: 'Extra large' },
        ],
      },
    ],
  },

  tables: {
    'employee.list': { hiddenColumns: ['email'] },
  },

  locale: {
    dateFormat: 'dd/MM/yyyy',
  },
};
