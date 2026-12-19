import { AlertTriangle, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { StateMessage } from './StateMessage';

interface ErrorStateProps {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  error,
  title = 'Something went wrong',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <StateMessage
      icon={AlertTriangle}
      tone="destructive"
      title={title}
      description={error ? getErrorMessage(error) : undefined}
      className={className}
      action={
        onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw aria-hidden /> Try again
          </Button>
        )
      }
    />
  );
}
