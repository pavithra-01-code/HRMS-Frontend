import { ShieldOff } from 'lucide-react';

import { StateMessage } from './StateMessage';

interface NoPermissionStateProps {
  description?: string;
  className?: string;
}

export function NoPermissionState({
  description = 'You do not have access to this area. Contact your administrator if you believe this is a mistake.',
  className,
}: NoPermissionStateProps) {
  return (
    <StateMessage
      icon={ShieldOff}
      title="Access restricted"
      description={description}
      className={className}
    />
  );
}
