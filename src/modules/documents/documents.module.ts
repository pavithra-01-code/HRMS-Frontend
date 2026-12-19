import { FileSignature } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { DOCUMENT_ROUTES } from './constants/documents.constants';

/** HR-6 Documents & e-Sign: policies, employee files and signature requests. */
export const documentsModule = defineModule({
  key: 'documents',
  name: 'Documents',
  description: 'Document library and e-signatures.',
  basePath: DOCUMENT_ROUTES.library,
  icon: FileSignature,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.DOCUMENT),
  accessPermissions: [PERMISSIONS.DOCUMENT.MANAGE],
  navigation: [
    {
      key: 'documents.library',
      label: 'Documents & e-Sign',
      path: DOCUMENT_ROUTES.library,
      permission: PERMISSIONS.DOCUMENT.MANAGE,
    },
  ],
  routes: () => import('./routes/documents.routes'),
});
