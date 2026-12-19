import { FileText } from 'lucide-react';

import { LETTER_TEMPLATES } from '@/modules/documents/letters/letterTemplates';

import type { RoleScreen } from '../../role.types';

/** Letter editors. They open from the cards on the Templates page, not the sidebar. */
export const LETTER_SCREENS: Record<string, RoleScreen> = Object.fromEntries(
  LETTER_TEMPLATES.map((template) => [
    template.id,
    {
      key: `hr.letter-${template.id}`,
      code: 'HR-X',
      title: template.name,
      path: template.path,
      icon: FileText,
      load: () => import('@/modules/documents/pages/TemplateEditorPage'),
    } satisfies RoleScreen,
  ]),
);
