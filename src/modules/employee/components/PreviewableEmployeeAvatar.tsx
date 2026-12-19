import type { MouseEvent } from 'react';

import { UserAvatar } from '@/components/common/UserAvatar';
import type { EmployeeRef } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { useEmployeePreviewOptional } from '../hooks/useEmployeePreview';
import type { Employee } from '../types/employee.types';

interface PreviewableEmployeeAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** When set, opens the card preview on click. Default true. */
  previewable?: boolean;
  employee?: Employee | EmployeeRef;
  designation?: string;
}

/** Employee headshot that opens the profile preview card when clicked. */
export function PreviewableEmployeeAvatar({
  name,
  src,
  size = 'sm',
  className,
  previewable = true,
  employee,
  designation,
}: PreviewableEmployeeAvatarProps) {
  const preview = useEmployeePreviewOptional();

  const avatar = (
    <UserAvatar name={name} src={src} size={size} className={className} />
  );

  if (!previewable || !preview) return avatar;

  const open = (event: MouseEvent) => {
    event.stopPropagation();
    if (employee && 'dateOfJoining' in employee) {
      preview.openPreview(employee);
      return;
    }
    preview.openPreview({
      fullName: employee?.fullName ?? name,
      avatarUrl: employee?.avatarUrl ?? src,
      ...(employee ? { employeeId: employee.id, code: employee.code } : {}),
      designation,
    });
  };

  return (
    <button
      type="button"
      className={cn(
        'inline-flex shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      aria-label={`Open profile for ${name}`}
      onClick={open}
    >
      {avatar}
    </button>
  );
}
