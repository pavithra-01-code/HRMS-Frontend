import type { MouseEvent } from 'react';

import { UserAvatar } from '@/components/common/UserAvatar';
import { useEmployeePreviewOptional } from '@/modules/employee';
import { cn } from '@/utils/cn';

import { employeeForDemoName } from './employeeForDemoName';
import { isRealPhotoUrl } from './photoFor';

interface PersonAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Opens the employee preview card on click. Default true when the provider is mounted. */
  previewable?: boolean;
  employeeId?: string;
  code?: string;
  designation?: string;
}

/** Employee photo when the API sent one; otherwise first and last initials. */
export function PersonAvatar({
  name,
  src,
  previewable = true,
  employeeId,
  code,
  designation,
  className,
  ...rest
}: PersonAvatarProps) {
  const preview = useEmployeePreviewOptional();
  const avatarSrc = isRealPhotoUrl(src) ? src : undefined;

  const avatar = <UserAvatar name={name} src={avatarSrc} className={className} {...rest} />;

  if (!previewable || !preview) return avatar;

  const open = (event: MouseEvent) => {
    event.stopPropagation();
    const directory = employeeId && code ? undefined : employeeForDemoName(name);
    const photo = avatarSrc ?? (isRealPhotoUrl(directory?.avatarUrl) ? directory.avatarUrl : undefined);
    preview.openPreview({
      fullName: name,
      avatarUrl: photo,
      ...(directory
        ? {
            employeeId: directory.id,
            code: directory.code,
            designation: designation ?? directory.designation,
          }
        : employeeId && code
          ? { employeeId, code, designation: designation ?? 'Employee' }
          : designation
            ? { designation }
            : {}),
    });
  };

  return (
    <button
      type="button"
      className={cn(
        'inline-flex shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
      aria-label={`Open profile for ${name}`}
      onClick={open}
    >
      {avatar}
    </button>
  );
}
