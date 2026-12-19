import { useLocation } from 'react-router';

import { NotFoundState } from '@/components/feedback/NotFoundState';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

import { TemplateEditor } from '../components/TemplateEditor';
import { templateByPath } from '../letters/letterTemplates';

/** Opens the letter already configured for this route. There is no template picker. */
export default function TemplateEditorPage() {
  const { pathname } = useLocation();
  const template = templateByPath(pathname);
  usePageTitle(template?.name ?? 'Letter');
  if (!template) return <NotFoundState />;
  return <TemplateEditor key={template.id} template={template} />;
}
