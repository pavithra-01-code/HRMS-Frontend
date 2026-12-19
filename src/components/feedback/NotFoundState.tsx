import { SearchX } from 'lucide-react';
import type { ReactNode } from 'react';

import { StateMessage } from './StateMessage';

interface NotFoundStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function NotFoundState({
  title = 'Page not found',
  description = 'The page or record you are looking for does not exist or was removed.',
  action,
  className,
}: NotFoundStateProps) {
  return (
    <StateMessage
      icon={SearchX}
      title={title}
      description={description}
      action={action}
      className={className}
    />
  );
}
